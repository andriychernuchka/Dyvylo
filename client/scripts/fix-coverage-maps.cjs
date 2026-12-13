/*
 * nyc source-map repair.
 *
 * Vite instruments the React-transformed output, so every coverage entry
 * carries an `inputSourceMap` back to the original JSX. Some of those maps
 * only contain a mapping for the first token of a source line. The
 * `source-map` consumer used by istanbul requires a mapping on the exact
 * generated line, so statements that end on a line without a mapping are
 * dropped — which zeroes out small files such as App.jsx or Footer.jsx.
 *
 * This script adds a mapping at column 0 of every generated line that has
 * none (reusing the closest preceding original position) and stores the
 * original file content in the map. The resulting report keeps accurate
 * percentages and points at real source lines.
 */
const fs = require('node:fs');
const path = require('node:path');
const { SourceMapConsumer, SourceMapGenerator } = require('source-map');

const coverageFile = path.join(process.cwd(), '.nyc_output', 'out.json');

if (!fs.existsSync(coverageFile)) {
  console.log('[coverage] no .nyc_output/out.json found, nothing to repair');
  process.exit(0);
}

const coverage = JSON.parse(fs.readFileSync(coverageFile, 'utf8'));
let repaired = 0;

for (const [filePath, entry] of Object.entries(coverage)) {
  const inputMap = entry.inputSourceMap;

  if (!inputMap || !inputMap.mappings) continue;

  const consumer = new SourceMapConsumer(inputMap);
  const mappings = [];

  consumer.eachMapping((mapping) => {
    if (mapping.source != null) mappings.push(mapping);
  });

  if (mappings.length === 0) continue;

  const lines = new Map();
  let maxLine = 0;

  for (const mapping of mappings) {
    if (!lines.has(mapping.generatedLine)) lines.set(mapping.generatedLine, []);
    lines.get(mapping.generatedLine).push(mapping);
    maxLine = Math.max(maxLine, mapping.generatedLine);
  }

  for (const statement of Object.values(entry.statementMap || {})) {
    maxLine = Math.max(maxLine, statement.end.line);
  }

  const generator = new SourceMapGenerator({
    file: inputMap.file,
    sourceRoot: inputMap.sourceRoot,
  });
  const sources = new Set();
  let previous = null;

  for (let line = 1; line <= maxLine; line += 1) {
    const lineMappings = lines.get(line);

    if (lineMappings) {
      for (const mapping of lineMappings) {
        generator.addMapping({
          source: mapping.source,
          original: {
            line: mapping.originalLine,
            column: mapping.originalColumn,
          },
          generated: { line, column: mapping.generatedColumn },
        });
        sources.add(mapping.source);
      }
      previous = lineMappings[0];
      continue;
    }

    if (!previous) continue;

    generator.addMapping({
      source: previous.source,
      original: { line: previous.originalLine, column: 0 },
      generated: { line, column: 0 },
    });
    sources.add(previous.source);
  }

  let sourceContent = null;

  try {
    sourceContent = fs.readFileSync(filePath, 'utf8');
  } catch {
    sourceContent = null;
  }

  for (const source of sources) {
    if (sourceContent) generator.setSourceContent(source, sourceContent);
  }

  entry.inputSourceMap = JSON.parse(generator.toString());
  repaired += 1;
}

fs.writeFileSync(coverageFile, JSON.stringify(coverage));
console.log(`[coverage] repaired source maps for ${repaired} file(s)`);
