import { queryOptions } from '@tanstack/react-query';
import { getExams } from './exams.functions';
import type { ExamType } from './exams';
export const examsQuery = (type: ExamType, page: number) => queryOptions({ queryKey: ['exams', type, page], queryFn: () => getExams({ data: { type, page } }) });
