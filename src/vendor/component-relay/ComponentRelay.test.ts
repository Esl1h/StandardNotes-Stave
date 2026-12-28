import ComponentRelay from './ComponentRelay';

const registered = {
  action: 'component-registered',
  sessionKey: 'k',
  componentData: {},
  data: { environment: 'web', platform: 'linux', uuid: 'u', activeThemeUrls: [] },
};

const send = (source: unknown) =>
  window.dispatchEvent(new MessageEvent('message', { data: registered, origin: 'null', source: source as Window }));

describe('ComponentRelay message source', () => {
  it('registers on a message from the parent window', () => {
    const onReady = vi.fn();
    const relay = new ComponentRelay({
      targetWindow: window,
      onReady,
      handleRequestForContentHeight: () => undefined,
    });
    send(window.parent);
    expect(onReady).toHaveBeenCalledTimes(1);
    relay.deinit();
  });

  it('ignores a message from any other window', () => {
    const onReady = vi.fn();
    const relay = new ComponentRelay({
      targetWindow: window,
      onReady,
      handleRequestForContentHeight: () => undefined,
    });
    send({} as Window);
    expect(onReady).not.toHaveBeenCalled();
    relay.deinit();
  });
});

describe('ComponentRelay.releaseSavedPayloads', () => {
  // The method runs on the private state, without a full registration.
  const run = (sentMessages: unknown) =>
    (ComponentRelay.prototype as unknown as { releaseSavedPayloads: () => void }).releaseSavedPayloads.call(
      { sentMessages }
    );

  it('empties the items of a save, keeping the id for the reply', () => {
    const message = {
      messageId: 'm1',
      data: { items: [{ content_type: 'Note', content: { text: 'the whole note' } }] },
    };
    run([message]);
    expect(message.data.items).toEqual([]);
    expect(message.messageId).toBe('m1');
  });

  it('leaves messages without an items payload alone', () => {
    const message = { messageId: 'm2', data: { uuid: 'n1' } };
    run([message]);
    expect(message.data).toEqual({ uuid: 'n1' });
  });
});
