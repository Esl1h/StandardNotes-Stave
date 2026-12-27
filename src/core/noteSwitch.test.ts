/**
 * The switch between two notes, through the real component relay and a fake app.
 */
import { NoteBridge } from './noteBridge';

interface Message {
  action: string;
  data: { items: Array<{ uuid: string; content: { text: string } }> };
}

const connect = () => {
  vi.useFakeTimers();
  const posted: Message[] = [];
  // Copied on arrival: the relay keeps changing the objects it sends.
  vi.spyOn(window.parent, 'postMessage').mockImplementation(
    (message: unknown) => void posted.push(JSON.parse(JSON.stringify(message)))
  );
  const app = (data: object) =>
    window.dispatchEvent(
      new MessageEvent('message', { data, origin: 'null', source: window.parent })
    );
  const delegate = {
    setEditorRawText() {},
    clearUndoHistory() {},
    setLocked() {},
    setSpellcheck() {},
  };
  const bridge = new NoteBridge(delegate as never, (text) => text);
  app({
    action: 'component-registered',
    sessionKey: 'k',
    componentData: {},
    data: { environment: 'web', platform: 'linux', uuid: 'c', activeThemeUrls: [] },
  });
  const stream = posted.find((message) => message.action === 'stream-context-item');
  const open = (uuid: string, extra: object = {}) =>
    app({
      action: 'reply',
      original: stream,
      data: { item: { uuid, content: { text: `${uuid} text` }, ...extra } },
    });
  const saves = () =>
    posted
      .filter((message) => message.action === 'save-items')
      .map((message) => message.data.items.map((item) => `${item.uuid}: ${item.content.text}`));
  return { bridge, open, saves, wait: () => vi.advanceTimersByTime(400) };
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('saves an edit into the note on screen, not into the one being opened', () => {
  const { bridge, open, saves, wait } = connect();
  open('A');
  // The app can send the metadata of the next note before its text.
  open('B', { isMetadataUpdate: true });
  bridge.onEditorValueChanged('A edited');
  open('B');
  bridge.onEditorValueChanged('B edited');
  wait();
  expect(saves().flat()).toContain('A: A edited');
  expect(saves().flat()).toContain('B: B edited');
  expect(saves().flat()).not.toContain('B: A edited');
});

it('does not send a note again after switching away from it', () => {
  const { bridge, open, saves, wait } = connect();
  open('A');
  bridge.onEditorValueChanged('A edited');
  open('B');
  bridge.onEditorValueChanged('B edited');
  wait();
  expect(saves()).toEqual([['A: A edited'], ['B: B edited']]);
});
