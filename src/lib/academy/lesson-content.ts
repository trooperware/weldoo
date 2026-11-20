import {safeLessonMedia,lessonVideoUrl} from './lesson-media';
export {safeLessonMedia,lessonVideoUrl} from './lesson-media';
import sanitizeHtml from 'sanitize-html';
import type {CourseChapter} from './curriculum';
export function safeLessonHtml(value:string){return sanitizeHtml(value,{allowedTags:['p','br','div','span','h1','h2','h3','h4','strong','b','em','i','u','s','ul','ol','li','blockquote','a','code','pre'],allowedAttributes:{a:['href','target','rel'],p:['style'],div:['style'],span:['style']},allowedSchemes:['https','http','mailto'],allowProtocolRelative:false,allowedStyles:{'*':{'text-align':[/^(left|right|center|justify)$/]}},transformTags:{a:(_tag,attrs)=>({tagName:'a',attribs:{...attrs,target:'_blank',rel:'noopener noreferrer'}})}});}
// Sanitize on the server before any content reaches the client or SSR HTML.
export function sanitizeCurriculum(chapters:CourseChapter[],allowLocal=false):CourseChapter[]{return chapters.map(ch=>({...ch,lessons:ch.lessons.map(lesson=>({...lesson,blocks:lesson.blocks.map(block=>({...block,...('text'in block?{text:safeLessonHtml(block.text)}:{}),...('url'in block?{url:lessonVideoUrl(block.url,allowLocal)??''}:{}),...('img'in block?{img:safeLessonMedia(block.img,allowLocal)??''}:{})}))}))}));}
