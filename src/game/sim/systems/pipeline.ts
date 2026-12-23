import { applyCommandsSystem } from './applyCommands';
import type { SystemFn } from './context';
import { damageSystem } from './damage';
import { deathsSystem } from './deaths';
import { levelingSystem } from './leveling';
import { movementSystem } from './movement';
import { physicsSyncSystem } from './physicsSync';
import { pickupsSystem } from './pickups';
import { projectilesSystem } from './projectiles';
import { recordPreviousSystem } from './recordPrevious';
import { runEndSystem } from './runEnd';
import { spatialHashSystem } from './spatialHash';
import { spawningSystem } from './spawning';
import { steeringSystem } from './steering';
import { targetingSystem } from './targeting';
import { timelineSystem } from './timeline';
import { weaponsSystem } from './weapons';

/** One step of the tick: a name for tests and tooling, and the system to run. */
export interface PipelineEntry {
  readonly name: string;
  readonly run: SystemFn;
}

/**
 * THE tick order, defined in one place. Changing it changes the game, so it is a reviewed change
 * (CLAUDE.md section 4.3): commands, targeting, steering and movement, physics sync, weapons,
 * projectiles, damage, deaths and drops, pickups, leveling, spawning and timeline, run end. The
 * event flush happens when `step` returns the events collected along the way.
 */
export const PIPELINE: readonly PipelineEntry[] = [
  { name: 'recordPrevious', run: recordPreviousSystem },
  { name: 'applyCommands', run: applyCommandsSystem },
  { name: 'movement', run: movementSystem },
  { name: 'targeting', run: targetingSystem },
  { name: 'spatialHash', run: spatialHashSystem },
  { name: 'steering', run: steeringSystem },
  { name: 'spatialHashAfterSteering', run: spatialHashSystem },
  { name: 'physicsSync', run: physicsSyncSystem },
  { name: 'weapons', run: weaponsSystem },
  { name: 'projectiles', run: projectilesSystem },
  { name: 'damage', run: damageSystem },
  { name: 'deaths', run: deathsSystem },
  { name: 'pickups', run: pickupsSystem },
  { name: 'leveling', run: levelingSystem },
  { name: 'spawning', run: spawningSystem },
  { name: 'timeline', run: timelineSystem },
  { name: 'runEnd', run: runEndSystem },
];
