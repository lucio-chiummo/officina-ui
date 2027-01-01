import type { ParserOptions } from 'react-docgen-typescript';

import { dirname } from 'node:path';
import { withCompilerOptions } from 'react-docgen-typescript';
import ts from 'typescript';

/**
 * A react-docgen-typescript parser that reads and parses each source file once.
 *
 * `withCustomConfig(…).parse(file)` starts from nothing for every component, so it parses React's
 * and the DOM's types again each time. Every component still gets a program and a type checker of
 * its own here: with one for all of them, the order of the members of a union would depend on the
 * other components.
 */
export function createDocgenParser(tsconfigPath: string, options: ParserOptions) {
  const { config, error } = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  const { options: compilerOptions, errors } = ts.parseJsonConfigFileContent(
    config,
    ts.sys,
    dirname(tsconfigPath),
    {},
    tsconfigPath,
  );
  if (errors.length > 0) {
    throw new Error(ts.flattenDiagnosticMessageText(errors[0].messageText, '\n'));
  }

  const host = ts.createCompilerHost(compilerOptions);
  const readSourceFile = host.getSourceFile.bind(host);
  const sourceFiles = new Map<string, ts.SourceFile | undefined>();
  host.getSourceFile = (fileName, languageVersionOrOptions) => {
    // The same file is parsed differently as ESM and as CommonJS.
    const format =
      typeof languageVersionOrOptions === 'object'
        ? languageVersionOrOptions.impliedNodeFormat
        : undefined;
    const key = `${format}:${fileName}`;
    if (!sourceFiles.has(key)) {
      sourceFiles.set(key, readSourceFile(fileName, languageVersionOrOptions));
    }
    return sourceFiles.get(key);
  };

  const parser = withCompilerOptions(compilerOptions, options);
  return {
    parse: (file: string) =>
      parser.parseWithProgramProvider(file, () => ts.createProgram([file], compilerOptions, host)),
  };
}
