import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createRepair, pageLink, STEPS } from './procedure.js';

const corpus = JSON.parse(readFileSync(new URL('../../projects/field-assist/data/corpus.json', import.meta.url)));

test('every quote stands word for word in the handbook, on the page that is named', () => {
  STEPS.forEach((step) => {
    const passages = step.passages.map((id) => corpus.passages.find((passage) => passage.id === id));
    const text = passages.map((passage) => passage.sentences.join(' ')).join(' ');
    [step.quote, step.why].filter(Boolean).forEach((quote) => assert.ok(text.includes(quote), `${step.id}: ${quote}`));
    assert.ok(passages.some((passage) => passage.page === step.page && passage.pdf_page === step.pdfPage), step.id);
  });
  STEPS.forEach((step) => assert.equal(pageLink(step), `${corpus.chapters[step.page.split('-')[0]].url}#page=${step.pdfPage}`));
});

const at = (id) => STEPS.findIndex((step) => step.id === id);
const finish = (repair) => {
  while (!repair.done) {
    const step = repair.current;
    if (step.choices) repair.choose(step.choices.find((choice) => choice.right).id);
    else if (step.id === 'torque') { repair.move(step.part, 1.05); repair.release(step.part); } else repair.move(step.part, 1);
  }
};

test('a careful repair ends without mistakes', () => {
  const repair = createRepair();
  finish(repair);
  assert.equal(repair.state.step, STEPS.length);
  assert.deepEqual(repair.state.mistakes, []);
});

test('steps cannot be skipped with another part', () => {
  const repair = createRepair();
  assert.equal(repair.move('torque-wrench', 1), false);
  assert.equal(repair.choose('replace'), false);
  assert.equal(repair.state.step, 0);
});

test('a pull to the side is a mistake, a straight one is not', () => {
  const repair = createRepair({ step: at('pull-lead'), mistakes: [] });
  assert.equal(repair.pull(0.1, 0.01), true);
  assert.equal(repair.pull(0.05, 0.06), false);
  assert.deepEqual(repair.state.mistakes, ['side-load']);
  assert.equal(repair.current.id, 'pull-lead');
});

test('torque counts when the wrench is let go: early, right, and too far', () => {
  const repair = createRepair({ step: at('torque'), mistakes: [] });
  repair.move('torque-wrench', 0.6);
  assert.equal(repair.release('torque-wrench'), false);
  assert.deepEqual(repair.state.mistakes, []);
  repair.move('torque-wrench', 1.3);
  assert.equal(repair.release('torque-wrench'), false);
  assert.deepEqual(repair.state.mistakes, ['over-torque']);
  repair.move('torque-wrench', 1.04);
  assert.equal(repair.release('torque-wrench'), true);
});

test('a wrong choice is explained and can be made again', () => {
  const repair = createRepair({ step: at('gauge'), mistakes: [] });
  assert.equal(repair.choose('flat'), false);
  assert.match(repair.state.message, /flat gauge/i);
  assert.equal(repair.choose('round'), true);
});

test('the whole repair can also be done with the button, and that is counted', () => {
  const repair = createRepair();
  while (!repair.done) repair.help();
  repair.help();
  assert.equal(repair.state.helped, STEPS.length);
  assert.equal(createRepair(repair.save()).state.helped, STEPS.length);
  repair.restart();
  assert.equal(repair.state.helped, 0);
});

test('progress is saved, and damaged data starts from the beginning', () => {
  const repair = createRepair();
  repair.move('switch', 1);
  assert.equal(createRepair(JSON.parse(JSON.stringify(repair.save()))).current.id, 'loosen-lead');
  [{ step: 99, mistakes: [] }, { step: 'x' }, {}, null].forEach((saved) => assert.equal(createRepair(saved).state.step, 0));
});
