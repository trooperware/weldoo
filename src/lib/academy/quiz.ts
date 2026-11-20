import type {LessonBlock} from './curriculum';
export type CourseQuiz=Extract<LessonBlock,{type:'quiz'}>;
export function gradeCourseQuiz(questions:CourseQuiz['questions'],answers:(number|undefined)[]){
 if(!questions.length||answers.length!==questions.length||questions.some((q,i)=>!Number.isInteger(answers[i])||answers[i]!<0||answers[i]!>=q.opts.length))return 'incomplete' as const;
 return questions.every((q,i)=>q.correct===answers[i])?'correct' as const:'incorrect' as const;
}
