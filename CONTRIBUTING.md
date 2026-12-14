# Contributing

For rendering bugs include the smallest scene JSON, Node and browser versions, expected behavior and a screenshot you can share. Remove local paths and private assets. For a new preset explain the intended scale and camera travel.

Run from the repository root with Node 22 and Python 3.10+.

```sh
npm ci --prefix template --ignore-scripts
cd template
npx playwright install chromium
cd ..
python tests/cache.py
node --test tests/smoke.mjs
```

The smoke test writes ignored smoke-* directories for inspection. It tests all six environments without asset downloads. The room test omits external props. For camera or lighting changes also inspect the five check views with a populated scene. Include the seed and a before/after image in the pull request.

Keep changes focused, include tests for regressions and preserve compatibility with existing items arrays. Contributions are distributed under MIT.
