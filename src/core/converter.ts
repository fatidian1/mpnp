import type { ConversionContext, ConversionResult } from '@/types';

import type { Command } from './command';

export interface CommandConverter {
  readonly commandNames: readonly string[];
  convert(command: Command, ctx: ConversionContext): Promise<ConversionResult> | ConversionResult;
}
