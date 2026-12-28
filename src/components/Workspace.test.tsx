import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readPreference, setPreferenceStore } from '../core/preferences';
import Workspace from './Workspace';

const { one, two } = vi.hoisted(() => {
  const instance = () => ({
    render: vi.fn(async () => ({ errors: [] })),
    setTheme: vi.fn(),
    destroy: vi.fn(),
  });
  const fakeEngine = (id: string, label: string, prefix: string) => ({
    id,
    label,
    extension: id,
    detect: (src: string) => src.startsWith(prefix),
    title: () => undefined,
    template: () => `${prefix} template`,
    example: () => `${prefix} example`,
    emit: (cmd: { kind: string; dur?: number }, ctx: { from: number; to: number }) => ({
      from: ctx.from,
      to: ctx.to,
      insert: cmd.kind === 'note' ? `<${label} note ${cmd.dur}>` : `<${cmd.kind}>`,
    }),
    mount: vi.fn(async () => instance()),
    language: vi.fn(() => []),
    tools: () => [
      {
        id: 'quarter',
        label: 'Quarter note',
        icon: 'quarter',
        group: 'Duration',
        cmd: { kind: 'note', pitch: '', dur: 4 },
      },
      { id: 'bar', label: 'Bar line', icon: 'bar', group: 'Bars', cmd: { kind: 'bar' } },
    ],
    cheatsheet: () => [{ title: 'Notes', rows: [{ syntax: 'C', meaning: 'Middle C' }] }],
  });
  return { one: fakeEngine('one', 'One', '1:'), two: fakeEngine('two', 'Two', '2:') };
});

vi.mock('../engines/registry', () => ({
  ENGINES: [one, two],
  engineById: (id: string) => [one, two].find((engine) => engine.id === id),
  detectEngine: (src: string, defaultId = '') =>
    [one, two].find((engine) => engine.detect(src)) ??
    [one, two].find((engine) => engine.id === defaultId) ??
    one,
}));

const setup = (text: string, { locked = false } = {}) => {
  const onTextChange = vi.fn();
  const view = render(
    <Workspace
      rawText={text}
      epoch={1}
      locked={locked}
      mobile={false}
      onTextChange={onTextChange}
    />
  );
  return { onTextChange, view };
};

beforeEach(() => {
  window.localStorage.clear();
  setPreferenceStore(null);
});

test('offers the engines for an empty note and starts from a template', () => {
  const { onTextChange } = setup('');

  fireEvent.click(screen.getByRole('button', { name: 'Two' }));

  expect(onTextChange).toHaveBeenCalledWith('2: template');
  expect(window.localStorage.getItem('standardnotes-stave-default-engine')).toBe('two');
});

test('an empty note opens an example', () => {
  const { onTextChange } = setup('');

  fireEvent.click(screen.getByRole('button', { name: 'Two example' }));
  expect(onTextChange).toHaveBeenCalledWith('2: example');
  fireEvent.click(screen.getByRole('menuitem', { name: 'File' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Open the One example' }));
  expect(onTextChange).toHaveBeenLastCalledWith('1: example');
});

test('a written note does not offer to open an example', () => {
  setup('1: notes');

  fireEvent.click(screen.getByRole('menuitem', { name: 'File' }));
  expect(screen.getByRole('menuitem', { name: 'Open the Two example' })).toHaveAttribute(
    'aria-disabled',
    'true'
  );
});

test('shows the detected engine and mounts its renderer', async () => {
  setup('2: notes');

  expect(screen.getByRole('combobox', { name: 'Notation' })).toHaveValue('two');
  await waitFor(() => expect(two.mount).toHaveBeenCalled());
});

test('a toolbar button inserts the engine syntax at the cursor', () => {
  const { onTextChange } = setup('1: ');

  fireEvent.click(screen.getByRole('button', { name: 'Quarter note' }));

  expect(onTextChange).toHaveBeenLastCalledWith('<One note 4>1: ');
});

test('a duration key inserts a note when the focus is outside the source', () => {
  const { onTextChange } = setup('1: ');

  fireEvent.keyDown(document.body, { code: 'Digit4', key: '4' });

  expect(onTextChange).toHaveBeenLastCalledWith('<One note 8>1: ');
});

test('switching the engine of a written note asks first and keeps the text', async () => {
  const { onTextChange } = setup('1: notes');
  const select = screen.getByRole('combobox', { name: 'Notation' });

  fireEvent.change(select, { target: { value: 'two' } });
  expect(screen.getByRole('dialog', { name: 'Switch to Two?' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(select).toHaveValue('one');

  fireEvent.change(select, { target: { value: 'two' } });
  fireEvent.click(screen.getByRole('button', { name: 'Switch' }));
  expect(select).toHaveValue('two');
  expect(onTextChange).not.toHaveBeenCalled();
});

test('a locked note disables the tools and the engine choice', () => {
  setup('1: notes', { locked: true });

  expect(screen.getByRole('button', { name: 'Quarter note' })).toBeDisabled();
  expect(screen.getByRole('combobox', { name: 'Notation' })).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('locked');
});

test('Help shows the engine cheat sheet', () => {
  setup('1: notes');

  fireEvent.click(screen.getByRole('menuitem', { name: 'Help' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'One cheat sheet' }));

  const dialog = screen.getByRole('dialog', { name: 'One cheat sheet' });
  expect(dialog).toHaveTextContent('Middle C');
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('the view menu changes and remembers the layout', () => {
  const { view } = setup('1: notes');

  fireEvent.click(screen.getByRole('menuitem', { name: 'View' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Rendering only' }));

  expect(view.container.querySelector('.source-pane')).toBeNull();
  expect(window.localStorage.getItem('standardnotes-stave-view')).toBe('render');
});

test('Ctrl+Shift+M hides and shows the bars', () => {
  setup('1: notes');

  act(() => {
    fireEvent.keyDown(document.body, { code: 'KeyM', key: 'M', ctrlKey: true, shiftKey: true });
  });
  expect(screen.queryByRole('menubar')).toBeNull();
  expect(screen.queryByRole('toolbar')).toBeNull();

  fireEvent.keyDown(document.body, { code: 'KeyM', key: 'M', ctrlKey: true, shiftKey: true });
  expect(screen.getByRole('menubar')).toBeInTheDocument();
});

test('a failed playback says why and shows Play again', async () => {
  const player = {
    play: vi.fn(async () => {
      throw new Error('The piano samples could not be loaded (C4).');
    }),
    pause: vi.fn(),
    stop: vi.fn(),
    setSpeed: vi.fn(),
    setLoop: vi.fn(),
    onStateChange: vi.fn((cb: (state: object) => void) =>
      cb({ playing: false, speed: 1, loop: false })
    ),
  };
  one.mount.mockImplementationOnce(
    async () =>
      ({
        render: vi.fn(async () => ({ errors: [] })),
        setTheme: vi.fn(),
        destroy: vi.fn(),
        player,
      }) as never
  );
  setup('1: notes');

  fireEvent.click(await screen.findByRole('button', { name: 'Play' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('samples could not be loaded (C4)');
  expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
});

test('offers the views, track and click controls of the renderer', async () => {
  const setView = vi.fn();
  const setTrackMute = vi.fn();
  const setTrackSolo = vi.fn();
  const setMetronome = vi.fn();
  const setCountIn = vi.fn();
  const player = {
    play: vi.fn(),
    pause: vi.fn(),
    stop: vi.fn(),
    setSpeed: vi.fn(),
    setLoop: vi.fn(),
    setTrackMute,
    setTrackSolo,
    setMetronome,
    setCountIn,
    onStateChange: vi.fn((cb: (state: object) => void) =>
      cb({
        playing: false,
        speed: 1,
        loop: false,
        metronome: false,
        countIn: true,
        tracks: [
          { name: 'Guitar', muted: false, solo: false },
          { name: '', muted: true, solo: false },
        ],
      })
    ),
  };
  one.mount.mockImplementationOnce(
    async () =>
      ({
        render: vi.fn(async () => ({ errors: [] })),
        setTheme: vi.fn(),
        destroy: vi.fn(),
        player,
        views: [
          { id: 'both', label: 'Score and tab' },
          { id: 'tab', label: 'Tab' },
        ],
        setView,
      }) as never
  );
  setup('1: notes');
  await screen.findByRole('button', { name: 'Play' });

  fireEvent.click(screen.getByRole('menuitem', { name: 'View' }));
  expect(screen.getByRole('menuitemcheckbox', { name: 'Score and tab' })).toHaveAttribute(
    'aria-checked',
    'true'
  );
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Tab' }));
  await waitFor(() => expect(setView).toHaveBeenLastCalledWith('tab'));
  expect(window.localStorage.getItem('standardnotes-stave-render-view')).toBe('tab');

  fireEvent.click(screen.getByRole('menuitem', { name: 'Play' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Solo Guitar' }));
  expect(setTrackSolo).toHaveBeenCalledWith(0, true);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Play' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Mute Track 2' }));
  expect(setTrackMute).toHaveBeenCalledWith(1, false);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Play' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Metronome' }));
  expect(setMetronome).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Play' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Count-in' }));
  expect(setCountIn).toHaveBeenCalledWith(false);
});

test('a failed export says why', async () => {
  one.mount.mockImplementationOnce(
    async () =>
      ({
        render: vi.fn(async () => ({ errors: [] })),
        setTheme: vi.fn(),
        destroy: vi.fn(),
        exportFormats: ['midi'],
        export: vi.fn(async () => {
          throw new Error('No notes.');
        }),
      }) as never
  );
  setup('1: notes');
  // The renderer mounts asynchronously; its export formats come with it.
  await act(async () => {});

  fireEvent.click(screen.getByRole('menuitem', { name: 'File' }));
  fireEvent.click(screen.getByRole('menuitem', { name: /^Export MIDI file/ }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Export failed: No notes.');
});

describe('the pane divider', () => {
  const divider = () => screen.getByRole('separator', { name: 'Resize the panes' });

  test('moves five points with the arrow keys and saves it', () => {
    setup('1: notes');

    divider().focus();
    expect(divider()).toHaveAttribute('aria-valuenow', '50');
    fireEvent.keyDown(divider(), { key: 'ArrowRight' });

    expect(divider()).toHaveAttribute('aria-valuenow', '55');
    expect(readPreference('split')).toBe(0.55);
  });

  test.each(['pointerUp', 'pointerCancel'] as const)(
    'saves the last dragged position on %s',
    (end) => {
      setup('1: notes');
      const element = divider();
      Object.defineProperties(element, {
        setPointerCapture: { value: vi.fn() },
        hasPointerCapture: { value: () => true },
        offsetHeight: { value: 600 },
        offsetWidth: { value: 6 },
      });
      vi.spyOn(element.parentElement as HTMLElement, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        width: 1000,
        height: 600,
      } as DOMRect);

      fireEvent.pointerDown(element, { pointerId: 1 });
      fireEvent.pointerMove(element, { pointerId: 1, clientX: 300 });
      fireEvent.pointerMove(element, { pointerId: 1, clientX: 700 });
      expect(readPreference('split')).toBe(0.5);
      fireEvent[end](element, { pointerId: 1 });

      expect(readPreference('split')).toBe(0.7);
    }
  );
});

test('typing does not rebuild the highlighting', () => {
  const ui = (text: string) => (
    <Workspace rawText={text} epoch={1} locked={false} mobile={false} onTextChange={vi.fn()} />
  );
  const { rerender } = render(ui('1: a'));
  one.language.mockClear();

  rerender(ui('1: ab'));
  rerender(ui('1: abc'));

  expect(one.language).not.toHaveBeenCalled();
});

describe('importing a file', () => {
  const start = (text: string) => {
    let finish: (text: string) => void = () => {};
    const read = new Promise<string>((resolve) => {
      finish = resolve;
    });
    Object.assign(one, { importFile: vi.fn(() => read) });
    const onTextChange = vi.fn();
    const ui = (rawText: string, epoch: number) => (
      <Workspace
        rawText={rawText}
        epoch={epoch}
        locked={false}
        mobile={false}
        onTextChange={onTextChange}
      />
    );
    const { rerender, container } = render(ui(text, 1));
    fireEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Import into One…' }));
    const file = Object.assign(new File(['x'], 'song.gp'), {
      arrayBuffer: async () => new ArrayBuffer(1),
    });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    return {
      onTextChange,
      show: (rawText: string, epoch: number) => rerender(ui(rawText, epoch)),
      finish: () => act(async () => finish('1: imported')),
    };
  };

  afterEach(() => {
    Reflect.deleteProperty(one, 'importFile');
  });

  test('fills an empty note', async () => {
    const { onTextChange, finish } = start('');
    await finish();
    expect(onTextChange).toHaveBeenCalledWith('1: imported');
  });

  test.each(['', '1: other note'])('leaves a note opened meanwhile alone (%j)', async (other) => {
    const { onTextChange, show, finish } = start('');
    show(other, 2);
    await finish();

    expect(onTextChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(/another note was opened/i);
  });

  test('asks before replacing text that arrived meanwhile', async () => {
    const { onTextChange, show, finish } = start('');
    show('1: typed', 1);
    await finish();

    expect(onTextChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveTextContent('Replace the note with song.gp?');
  });

  test('the question closes when another note opens', async () => {
    const { show, finish } = start('1: notes');
    await finish();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    show('1: other note', 2);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
