// 英語・スペイン語・インドネシア語以外の言語の訳をまとめる。言語を足すときはここに1行足す。
import * as zh from './zh.js';
import * as hi from './hi.js';
import * as fr from './fr.js';
import * as bn from './bn.js';
import * as pt from './pt.js';
import * as de from './de.js';
import * as ko from './ko.js';
import * as my from './my.js';

/** @type {Record<string, { TEXT: Record<string, string>, PASSAGE: string[] }>} */
export const TL = { zh, hi, fr, bn, pt, de, ko, my };
