import type { Criatura } from "../tipos";
import { animais } from "./animais";
import { monstros } from "./monstros";

export const criaturas: Criatura[] = [...animais, ...monstros];
