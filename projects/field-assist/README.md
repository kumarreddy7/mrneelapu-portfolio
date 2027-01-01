# Field Assist

Answers aircraft engine maintenance questions with the exact passage and page from the FAA powerplant handbook. Says "not found" when the handbook does not cover the question.

Demo: <https://mrneelapu-portfolio.vercel.app/field-assist/>

## How it works

1. `field_assist/ingest.py` reads seven handbook chapters and splits them into 1,377 passages. Each keeps its page number and section heading. Figure captions and diagram labels are dropped.
2. `field_assist/search.py` ranks passages with BM25, a keyword ranking method. It uses only the Python standard library.
3. `field_assist/answer.py` measures how much of the question the best passage covers, giving rare words more weight. Below 60%, the answer is "not found".
4. `api/field-assist.py`, at the repository root, serves it over HTTP.

There is no language model in this version. Every answer is a direct quote, so it cannot invent a procedure.

## Results

Test set: 24 questions the handbook answers and 10 it does not.

| Measure | Result |
|---|---|
| Right page among the three shown | 22 of 24 |
| Answer text among the three shown | 20 of 24 |
| First result fully correct | 16 of 24 |
| Said "not found" when it should | 8 of 10 |
| Said "not found" when it should not | 3 of 24 |

"Fully correct" means the first result is on an expected page and contains an expected phrase.

How the questions were made:

- Passages were sampled at random and questions written from them, plus some from general knowledge. The writer had seen the passages, so wording may be closer to the text than a real user's would be.
- A first set of 60 was used for tuning. Its score on quoted text was poor, which led to showing whole passages instead of three sentences.
- The 34 test questions were written after that and scored with the settings already fixed.
- The set is small. One question moves a score by about 4 points.

## Known limits

- Keyword search misses questions that share few words with the text. "Why is silver not commonly used for aircraft wire?" fails this way.
- Questions made of common handbook words can slip past the "not found" check. "What is the minimum crew rest before a flight?" does.
- Passages do not run across page breaks, and some lists lose their order where the PDF has two columns.

## Next

- Add vector search and measure it against this baseline on the same questions.
- Add an optional language model that writes a short answer from the passages found, with the quote kept beside it.
- Separate document sets per customer, with login.

## Run it

From the repository root, with Python 3.12 or later:

```bash
python api/field-assist.py
```

In a second terminal, start the web page and open `/field-assist/`:

```bash
npm ci
npm run dev
```

Tests and scores:

```bash
pip install pytest
python -m pytest projects/field-assist
python projects/field-assist/eval/evaluate.py --failures
```

To rebuild the passages, download the chapter PDFs named in `ingest.py` from faa.gov, then run this from `projects/field-assist`:

```bash
python -m field_assist.ingest <folder with the PDFs>
```

## Source

Aviation Maintenance Technician Handbook-Powerplant, FAA-H-8083-32B (2023), U.S. Department of Transportation, Federal Aviation Administration. Text only; no images are included. This project is not affiliated with the FAA. It is a demo and must not be used to maintain an aircraft.
