import type { CommandParam } from './param';
import type { Command } from './command';
import { ConverterRegistry } from './registry';

let defaultRegistryInstance: ConverterRegistry | undefined;

function getDefaultRegistry(): ConverterRegistry {
  if (!defaultRegistryInstance) {
    defaultRegistryInstance = ConverterRegistry.createDefault();
  }
  return defaultRegistryInstance;
}

export function translateCommonFlags(params: readonly CommandParam[], cmd?: Command): CommandParam[] {
  return getDefaultRegistry().translateParams(params, cmd);
}
