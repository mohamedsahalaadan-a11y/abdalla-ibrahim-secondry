import {createClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase=url&&key?createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true}}):null;
export const SUBJECTS=['English','Somali','Arabic','Islamic','History','Geography','Chemistry','Biology','Physics','Math','ICT'];
export const CLASSES=['F1','F2','F3','F4'];
export const STAGES=['first_monthly','midterm_exam','second_monthly','final_exam'];
export const STAGE_LABELS={first_monthly:'First Monthly',midterm_exam:'Midterm Examination',second_monthly:'Second Monthly',final_exam:'Final Examination'};
export const limits={first_monthly:20,midterm_exam:80,second_monthly:20,final_exam:80};
export function calculate(marks){
 const rows=SUBJECTS.map(subject=>{const m=marks?.[subject]||{};const midComplete=Number.isFinite(m.first_monthly)&&Number.isFinite(m.midterm_exam);const finalComplete=Number.isFinite(m.second_monthly)&&Number.isFinite(m.final_exam);const mid=midComplete?m.first_monthly+m.midterm_exam:null;const fin=finalComplete?m.second_monthly+m.final_exam:null;return {subject,...m,mid,fin,result:mid!==null&&fin!==null?(mid+fin)/2:null};});
 const avg=k=>{const vals=rows.map(r=>r[k]).filter(Number.isFinite);return vals.length===11?vals.reduce((a,b)=>a+b,0)/11:null;};
 const midtermAverage=avg('mid'),finalAverage=avg('fin'),overallAverage=avg('result');
 return {rows,midtermAverage,finalAverage,overallAverage,status:overallAverage===null?'INCOMPLETE':overallAverage>=50?'PASS':'FAIL',complete:overallAverage!==null};
}
export const fmt=v=>v===null||v===undefined?'—':Number(v).toFixed(2).replace(/\.00$/,'');
