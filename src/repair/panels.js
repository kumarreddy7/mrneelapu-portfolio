import { createPanel, INK } from '../visionary/panel';
import { MISTAKES, STEPS } from './procedure';

/** Windows with the steps and the questions. Shown in a headset and with webcam hands; a screen has them as page text. */
export function createPanels({ repair, ask, choose, help, restart }) {
  const guide = createPanel({
    id: 'guide',
    title: 'Repair Guide',
    width: 0.74,
    height: 0.86,
    closable: false,
    draw(ink, width, height) {
      const step = repair.current;
      const inside = width - 68;
      if (!step) {
        let y = ink.text('Repair finished', 34, 78, { size: 46, weight: 760 });
        const { mistakes, helped } = repair.state;
        y = ink.text(mistakes.length ? `${mistakes.length} mistakes on the way:` : 'No mistakes.', 34, y + 8, { size: 31, width: inside });
        [...new Set(mistakes)].filter((id) => MISTAKES[id]).forEach((id) => { y = ink.text(MISTAKES[id], 34, y + 8, { size: 27, color: INK.muted, width: inside }); });
        if (helped) ink.text(`${helped} steps done with the button.`, 34, y + 12, { size: 27, color: INK.muted, width: inside });
        ink.button('Start again', 34, height - 112, 260, 80, restart, { on: true });
        return;
      }
      let y = ink.text(`Step ${repair.state.step + 1} of ${STEPS.length}`, 34, 50, { size: 26, color: INK.muted });
      y = ink.text(step.title, 34, y + 18, { size: 42, weight: 760, width: inside });
      y = ink.text(step.todo, 34, y + 2, { size: 30, width: inside });
      if (repair.state.message) y = ink.text(repair.state.message, 34, y + 10, { size: 28, weight: 650, color: INK.accent, width: inside });
      y = ink.text(`“${step.quote}”`, 34, y + 16, { size: 25, color: INK.muted, width: inside });
      ink.text(`FAA handbook, page ${step.page}`, 34, y + 2, { size: 23, color: INK.muted });
      if (step.choices) step.choices.forEach(({ id, label }, i) => ink.button(label, 34 + i * 342, height - 204, 324, 76, () => choose(id), { on: false, size: 28 }));
      const { context } = ink;
      context.fillStyle = INK.line;
      context.fillRect(34, height - 112, inside - 260, 10);
      context.fillStyle = INK.accent;
      context.fillRect(34, height - 112, (inside - 260) * Math.min(1, repair.state.progress), 10);
      ink.button('Do it for me', width - 264, height - 112, 200, 64, help, { size: 26 });
    },
  });

  const questions = createPanel({
    id: 'questions',
    title: 'Ask the handbook',
    width: 0.74,
    height: 0.86,
    closable: false,
    draw(ink, width, height) {
      const inside = width - 68;
      ask.suggestions().forEach((question, i) => ink.button(question, 34, 24 + i * 84, inside, 70, () => ask.send(question), { size: 27, key: `question-${i}` }));
      let y = 24 + ask.suggestions().length * 84 + 46;
      if (ask.canListen) {
        ink.button(ask.state.listening ? 'Listening' : 'Ask by voice', 34, y - 30, 260, 70, ask.listen, { on: ask.state.listening, size: 28 });
        y += 92;
      }
      const { question, text, page, busy } = ask.state;
      if (question) y = ink.text(question, 34, y, { size: 29, weight: 700, width: inside });
      if (busy) ink.text('Searching', 34, y + 4, { size: 27, color: INK.muted });
      if (text) {
        y = ink.text(text, 34, y + 4, { size: 26, width: inside });
        if (page && y < height - 20) ink.text(`FAA handbook, page ${page}`, 34, y + 4, { size: 23, color: INK.muted });
      }
    },
  });
  const all = [guide, questions];
  return {
    all,
    redraw: () => all.forEach((panel) => panel.redraw()),
    dispose: () => all.forEach((panel) => panel.dispose()),
  };
}
