import { PureAbility } from '@casl/ability';
import { Actions, Subjects } from './subjects.types';

export type AppAbility = PureAbility<[Actions, Subjects]>;
