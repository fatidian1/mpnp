import type { Command } from '@/core/command';

export enum PackageManager {
  NPM = 'npm',
  PNPM = 'pnpm',
}

export enum ParamKind {
  Positional = 'positional',
  LongFlag = 'long-flag',
  ShortFlag = 'short-flag',
  EndOfFlags = 'end-of-flags',
}

export interface ExecutionContext {
  cwd: string;
  env: NodeJS.ProcessEnv;
  stdout: NodeJS.WriteStream;
  stderr: NodeJS.WriteStream;
  dryRun?: boolean;
}

export interface ConversionContext {
  cwd: string;
  env: NodeJS.ProcessEnv;
  npmVersion: string;
  pnpmVersion: string;
}

export interface PostAction {
  readonly description: string;
  run(ctx: ExecutionContext): Promise<void>;
}
export type ConversionType = 'pnpm' | 'custom' | 'noop';
type BCResult<K extends ConversionType, T> = Record<
  K,
  Readonly<
    {
      type: K;
    } & T
  >
>;
export type ConversionResults = BCResult<
  'pnpm',
  {
    command: Command;
    postActions?: readonly PostAction[];
  }
> &
  BCResult<
    'custom',
    {
      description: string;
      handler: (ctx: ExecutionContext) => Promise<number | void>;
    }
  > &
  BCResult<
    'noop',
    {
      exitCode?: number;
    }
  >;

export type ConversionResult = ConversionResults[keyof ConversionResults];
