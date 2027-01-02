// The repair as plain data and rules, so it can be tested without a browser or a headset.
// Every `quote` stands word for word in the FAA handbook. `passages` names where, and a test checks it.

const FILES = { 4: '06_amtp_ch4.pdf', 8: '10_amtp_ch8.pdf' };
/** The handbook page of a step, such as 4-36. */
export const pageLink = (step) => `https://www.faa.gov/sites/faa.gov/files/${FILES[step.page.split('-')[0]]}#page=${step.pdfPage}`;

/**
 * `goal` is how far the step's one movement has to go, from 0 to 1. `choices` is a decision instead.
 * `part` is what the visitor has to take hold of.
 */
export const STEPS = [
  {
    id: 'magneto-off', title: 'Switch the magnetos off', part: 'switch',
    todo: 'Turn the magneto switch to OFF.',
    quote: 'Before starting to work on the aircraft or reciprocating engine, always be sure that the magneto switch is in the off position.',
    passages: [901], page: '8-6', pdfPage: 6,
  },
  {
    id: 'loosen-lead', title: 'Loosen the lead nut', part: 'elbow-wrench',
    todo: 'Put the elbow wrench on the nut and turn it counterclockwise, as the arrow shows.',
    quote: 'Using the special spark plug coupling elbow wrench, loosen and remove the spark plug to elbow coupling nut from the spark plug.',
    passages: [363], page: '4-35', pdfPage: 35,
  },
  {
    id: 'pull-lead', title: 'Pull the lead off', part: 'lead',
    todo: 'Pull the lead straight up. Do not bend it to the side.',
    quote: 'Take care to pull the lead straight out and in line with the centerline of the plug barrel.',
    why: 'If a side load is applied, damage to the barrel insulator and the ceramic lead terminal may result.',
    passages: [363, 364], page: '4-36', pdfPage: 36,
  },
  {
    id: 'break-loose', title: 'Break the plug loose', part: 'socket',
    todo: 'Put the deep socket on the plug and turn it counterclockwise, as the arrow shows.',
    quote: 'Apply steady pressure with one hand on the hinge handle, holding the socket in alignment with the other hand.',
    why: 'Failure to hold the socket in correct alignment causes the socket to tilt to one side and damage the spark plug.',
    passages: [365], page: '4-36', pdfPage: 36,
  },
  {
    id: 'to-tray', title: 'Put the plug in the tray', part: 'old-plug',
    todo: 'Carry the plug to the tray. Do not let it fall.',
    quote: 'After removing the plugs, they should be placed in a spark plug tray.',
    why: 'A dropped spark plug should be discarded.',
    passages: [365, 363], page: '4-36', pdfPage: 36,
  },
  {
    id: 'inspect', title: 'Inspect the firing end', part: 'old-plug',
    todo: 'Look at the firing end. Can this plug be used again?',
    quote: 'The firing end should be checked for insulator cracks, chips, and excessive electrode wear.',
    passages: [366], page: '4-36', pdfPage: 36,
    choices: [
      { id: 'replace', label: 'No, replace it', right: true },
      { id: 'reuse', label: 'Yes, clean it', wrong: 'The insulator is cracked. Cleaning does not repair a crack.' },
    ],
  },
  {
    id: 'gauge', title: 'Check the gap of the new plug', part: 'new-plug',
    todo: 'Which gauge do you use?',
    quote: 'When using the wire thickness gauge, insert the gauge in each gap parallel to the centerline of the center electrode.',
    why: 'A flat-type gauge gives an incorrect clearance indication because the massive ground electrodes are contoured to the shape of the round center electrode.',
    passages: [373], page: '4-38', pdfPage: 38,
    choices: [
      { id: 'round', label: 'Round wire gauge', right: true },
      { id: 'flat', label: 'Flat gauge', wrong: 'A flat gauge shows a wrong gap, because the electrodes are curved.' },
    ],
  },
  {
    id: 'gasket', title: 'Fit a new gasket', part: 'gasket',
    todo: 'Put the new gasket on the plug.',
    quote: 'Install a new spark plug gasket.',
    passages: [373], page: '4-38', pdfPage: 38,
  },
  {
    id: 'lubricant', title: 'Coat the threads', part: 'brush',
    todo: 'Brush antiseize compound on the threads. Keep it off the electrodes.',
    quote: 'When applying the antiseize compound to the threads, be extremely careful that none of the compound gets on the ground, center electrodes, or on the nose of the plug, where it can spread to the ground or center electrode during installation.',
    note: 'The handbook disagrees with itself here. Page 4-38 says to coat the first two or three threads from the electrode end. Page 4-35 says never to coat the first set. Follow the engine maker\'s manual.',
    passages: [374], page: '4-38', pdfPage: 38,
  },
  {
    id: 'finger-tight', title: 'Screw the plug in by hand', part: 'new-plug',
    todo: 'Put the plug in the hole and roll it clockwise, as the arrow shows, until it sits on the gasket.',
    quote: 'To install a spark plug, start it into the cylinder without using a wrench of any kind, and turn it until the spark plug is seated on the gasket.',
    why: 'If a high torque is needed to install the plug, dirty or damaged threads on either the plug or plug bushing are indicated.',
    passages: [377], page: '4-38', pdfPage: 38,
  },
  {
    id: 'torque', title: 'Tighten to the specified torque', part: 'torque-wrench',
    todo: 'Put the torque wrench on the plug and turn it clockwise. Let go when it clicks.',
    quote: 'After a spark plug has been seated with the fingers, use a torque wrench and tighten to the specified torque.',
    note: 'The handbook gives no number here. The engine maker\'s manual has the torque for each engine.',
    passages: [375], page: '4-38', pdfPage: 38,
  },
  {
    id: 'clean-lead', title: 'Clean the lead end', part: 'cloth',
    todo: 'Wipe the end of the lead with the cloth.',
    quote: 'Before installing the spark plug lead, carefully wipe the terminal sleeve and the integral seal with a cloth moistened with acetone or an approved solvent.',
    passages: [376], page: '4-38', pdfPage: 38,
  },
  {
    id: 'connect-lead', title: 'Put the lead back on', part: 'lead',
    todo: 'Push the lead straight down onto the plug. The nut then closes by itself here.',
    quote: 'After the plug lead is cleaned, inspect it for cracks and scratches.',
    passages: [376], page: '4-38', pdfPage: 38,
  },
];

export const MISTAKES = {
  'side-load': 'The lead was pulled to the side. That can break the insulator.',
  dropped: 'The plug fell. A dropped plug must be thrown away.',
  fouled: 'Compound got on the electrodes. It conducts, so the plug would not fire.',
  'over-torque': 'The wrench went past the click. Too much torque stretches the plug.',
};

const SIDE_LIMIT = 0.35; // Sideways share of a pull
const CLICK = 1;
const TOO_FAR = 1.2;

/** Runs the repair. `saved` is what `save()` returned on an earlier visit. */
export function createRepair(saved = null) {
  const valid = saved && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= STEPS.length && Array.isArray(saved.mistakes);
  const state = {
    step: valid ? saved.step : 0,
    progress: 0,
    message: '',
    helped: valid && Number.isInteger(saved.helped) ? saved.helped : 0, // Steps done by the button and not by hand
    mistakes: valid ? saved.mistakes.filter((id) => typeof id === 'string') : [],
  };
  const current = () => STEPS[state.step] ?? null;
  const next = () => {
    state.step += 1;
    state.progress = 0;
  };
  const wrong = (id, text = MISTAKES[id]) => {
    state.mistakes.push(id);
    state.message = text;
  };

  return {
    state,
    get current() { return current(); },
    get done() { return state.step >= STEPS.length; },

    /** The movement of this step has come this far. Only the right part counts. Returns true when the step is done. */
    move(part, progress) {
      const step = current();
      if (!step || step.choices || step.part !== part) return false;
      state.progress = Math.max(state.progress, Math.max(0, progress));
      if (step.id === 'torque') return false; // Ends when the wrench is let go
      if (state.progress < 1) return false;
      state.message = '';
      next();
      return true;
    },

    /** Lets go of a part. The torque is judged here: early means go on, late means too tight. */
    release(part) {
      const step = current();
      if (step?.id !== 'torque' || part !== step.part || state.progress < CLICK) return false;
      if (state.progress > TOO_FAR) {
        wrong('over-torque');
        state.progress = 0;
        return false;
      }
      state.message = '';
      next();
      return true;
    },

    /** How a pull goes: `along` the plug and `aside` from it, in metres. Returns false for a bad pull. */
    pull(along, aside) {
      if (current()?.id !== 'pull-lead' || aside < 0.03 || aside < Math.abs(along) * SIDE_LIMIT) return true;
      wrong('side-load');
      state.progress = 0;
      return false;
    },

    /** The brush touched the electrodes. */
    smear() {
      if (current()?.id === 'lubricant') wrong('fouled');
    },

    drop(part) {
      if (current()?.part !== part || current().id !== 'to-tray') return;
      wrong('dropped');
    },

    choose(id) {
      const choice = current()?.choices?.find((one) => one.id === id);
      if (!choice) return false;
      if (!choice.right) {
        wrong(`choice-${id}`, choice.wrong);
        return false;
      }
      state.message = '';
      next();
      return true;
    },

    /** Does the current step without the visitor's hands. */
    help() {
      const step = current();
      if (!step) return;
      state.helped += 1;
      state.message = '';
      next();
    },

    restart() {
      Object.assign(state, { step: 0, progress: 0, message: '', helped: 0, mistakes: [] });
    },
    save: () => ({ step: state.step, helped: state.helped, mistakes: [...state.mistakes] }),
  };
}
