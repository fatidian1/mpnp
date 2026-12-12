import { PackageManager } from '@/types';

import { Command } from './command';
import { CommandParam } from './param';
declare const FLAGS_WITH_ARGUMENT: string[];
const FLAG_SET = new Set(FLAGS_WITH_ARGUMENT);

export function parseArgs(rawTokens: readonly string[], pm: PackageManager = PackageManager.NPM): Command {
  const params: CommandParam[] = [];
  let commandName = '';
  let inEndOfFlags = false;

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];

    if (inEndOfFlags) {
      params.push(CommandParam.positional(token));
      continue;
    }

    if (token === '--') {
      inEndOfFlags = true;
      params.push(CommandParam.endOfFlags());
      continue;
    }

    if (token.startsWith('--')) {
      const eqIndex = token.indexOf('=');
      if (eqIndex !== -1) {
        const name = token.slice(2, eqIndex);
        const value = token.slice(eqIndex + 1);
        params.push(CommandParam.longFlag(name, value));
      } else {
        const name = token.slice(2);
        if (FLAG_SET.has(name) && i + 1 < rawTokens.length && !rawTokens[i + 1].startsWith('-')) {
          const value = rawTokens[++i];
          params.push(CommandParam.longFlag(name, value));
        } else {
          params.push(CommandParam.longFlag(name));
        }
      }
      continue;
    }

    if (token.startsWith('-') && token.length > 1) {
      const eqIndex = token.indexOf('=');
      if (eqIndex !== -1) {
        const name = token.slice(1, eqIndex);
        const value = token.slice(eqIndex + 1);
        params.push(CommandParam.shortFlag(name, value));
      } else {
        const name = token.slice(1);
        if (FLAG_SET.has(name) && i + 1 < rawTokens.length && !rawTokens[i + 1].startsWith('-')) {
          const value = rawTokens[++i];
          params.push(CommandParam.shortFlag(name, value));
        } else {
          params.push(CommandParam.shortFlag(name));
        }
      }
      continue;
    }

    // Positional argument
    if (!commandName) {
      commandName = token;
    } else {
      params.push(CommandParam.positional(token));
    }
  }

  return new Command({
    pm,
    name: commandName,
    params,
    rawTokens: [...rawTokens],
  });
}
