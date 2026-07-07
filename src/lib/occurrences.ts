export const TURMAS = [
  "6º ano",
  "7º ano regular",
  "7º ano integral",
  "8º ano",
  "9º ano",
  "1º ano EM integral",
  "2º ano EM integral",
  "3º ano EM integral",
] as const;

export type Turma = (typeof TURMAS)[number];

export const MOTIVOS = [
  "Agrediu verbalmente ou fisicamente o colega",
  "Causou dano ao patrimônio escolar",
  "Conversas e brincadeiras excessivas",
  "Desacato a funcionários da escola",
  "Matando aula nas dependências da escola",
  "Não fez as atividades",
  "Não utilização do uniforme escolar",
  "Uso de palavras chulas em sala",
  "Uso do celular para fins não pedagógicos",
  "Saiu da sala sem autorização",
  "Outro",
] as const;

export type Motivo = (typeof MOTIVOS)[number];
