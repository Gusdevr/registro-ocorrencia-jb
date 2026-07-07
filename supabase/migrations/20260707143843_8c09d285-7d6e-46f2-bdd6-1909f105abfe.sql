-- Substituir enum de turmas pelas novas turmas da E.E. José Bonifácio
DELETE FROM public.occurrences;
ALTER TABLE public.occurrences ALTER COLUMN turma TYPE text;
DROP TYPE public.turma_enum;
CREATE TYPE public.turma_enum AS ENUM (
  '6º ano',
  '7º ano regular',
  '7º ano integral',
  '8º ano',
  '9º ano',
  '1º ano EM integral',
  '2º ano EM integral',
  '3º ano EM integral'
);
ALTER TABLE public.occurrences ALTER COLUMN turma TYPE public.turma_enum USING turma::public.turma_enum;