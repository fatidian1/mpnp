import type { Command } from './command';
import type { ConversionContext, ConversionResult } from '@/types';

export interface CommandConverter {
  readonly commandNames: readonly string[];
  convert(command: Command, ctx: ConversionContext): Promise<ConversionResult> | ConversionResult;
}
