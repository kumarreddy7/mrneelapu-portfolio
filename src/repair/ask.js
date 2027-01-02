/** Two questions that fit the step. Each was checked to get a useful passage from Field Assist. */
const QUESTIONS = {
  lead: ['What happens if a side load is applied to the lead?', 'How is the spark plug lead cleaned?'],
  removal: ['What if a spark plug is dropped?', 'Why is a high torque needed to break the plug loose?'],
  inspect: ['What causes lead fouling of spark plugs?', 'How does erosion of the electrodes happen?'],
  install: ['Why does a flat gauge give an incorrect clearance?', 'How is the antiseize compound applied to the threads?'],
};
const GROUP = {
  'magneto-off': 'lead', 'loosen-lead': 'lead', 'pull-lead': 'lead', 'break-loose': 'removal', 'to-tray': 'removal', inspect: 'inspect',
  'clean-lead': 'lead', 'connect-lead': 'lead',
};

export const suggestionsFor = (step) => QUESTIONS[GROUP[step?.id] ?? 'install'];

/** Questions to the Field Assist service. Answers are quotes with their page, or "not found". */
export function createAsk({ repair, onChange }) {
  const Speech = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const state = { question: '', text: '', page: '', url: '', busy: false, listening: false };
  let latest = 0;
  const set = (change) => {
    Object.assign(state, change);
    onChange({ ...state });
  };

  const ask = {
    state,
    canListen: Boolean(Speech),
    suggestions: () => suggestionsFor(repair.current),

    async send(question) {
      const words = question.trim().slice(0, 300);
      if (!words) return;
      latest += 1;
      const mine = latest;
      set({ question: words, text: '', page: '', url: '', busy: true });
      let answer;
      try {
        const response = await fetch(`/api/field-assist?q=${encodeURIComponent(words)}`);
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const { found, sources } = await response.json();
        const [first] = sources;
        answer = found ? { text: first.highlight, page: first.page, url: first.url } : { text: 'The handbook does not answer this.' };
      } catch {
        answer = { text: navigator.onLine ? 'The search did not answer. Try again.' : 'Questions need a network. The repair steps work without one.' };
      }
      if (mine === latest) set({ busy: false, ...answer });
    },

    /** The browser turns speech into text. Some browsers send the sound to their maker for that. */
    listen() {
      if (!Speech || state.listening) return;
      const listener = new Speech();
      listener.lang = 'en-US';
      listener.onresult = (event) => ask.send(event.results[0][0].transcript);
      listener.onerror = ({ error }) => set({ text: error === 'not-allowed' ? 'The microphone is not allowed for this page.' : 'Nothing was heard. Try again.' });
      listener.onend = () => set({ listening: false });
      try {
        listener.start();
        set({ listening: true });
      } catch {
        set({ listening: false, text: 'Voice does not work in this browser.' });
      }
    },
  };
  return ask;
}
