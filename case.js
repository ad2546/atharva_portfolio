// Independent, fictional examples. No CRM, external model or form submission.
const deals = [
  {name:'Cedar & Loom',stage:'Decision',owner:'Maya',source:'Referral',days:4,booked:false,
   quote:'We’d like to sign Friday, but I still need security to take a look.',
   risk:'Friday is a target. Security has yet to review the proposal, and nobody has booked time for it.',
   action:'Ask who owns the security review and offer a short call before Friday.',
   draft:'You mentioned Friday as a target. Who should I send the security documents to, and would a walkthrough tomorrow help?'},
  {name:'Harbor Paper',stage:'Evaluation',owner:'Leo',source:'Inbound',days:9,booked:true,
   quote:'Our operations lead will bring the test file on Tuesday.',
   risk:'The review is booked. The remaining question is whether the test file represents a typical order.',
   action:'Confirm the test criteria before Tuesday and ask for one unusual order too.',
   draft:'For Tuesday, could you bring one typical order and one exception? We can walk through both together.'},
  {name:'Juniper Works',stage:'Discovery',owner:'Maya',source:'Inbound',days:24,booked:false,
   quote:'We spend half of Monday on reports. I’ll ask the team what they want to change.',
   risk:'The buyer described a problem, but the team hasn’t agreed on what a better report would look like.',
   action:'Invite the person who prepares the report to map the steps in a short working session.',
   draft:'Could we walk through Monday’s report with the person who prepares it? I’d like to understand which step takes longest.'},
  {name:'Orchard Press',stage:'Decision',owner:'Leo',source:'Referral',days:6,booked:true,
   quote:'Finance will join us on Thursday to review the two options.',
   risk:'Finance is involved, but the criteria for choosing between the options are unclear.',
   action:'Send a one-page comparison and ask which trade-off finance wants to discuss.',
   draft:'Ahead of Thursday, which differences would be most helpful for finance to see side by side?'}
];
const byId = id => document.getElementById(id);
const filters = [byId('step'),byId('rep'),byId('channel')];
const account = byId('account');
const prompts = document.querySelectorAll('[data-answer]');
let question = 'risk';
for (const deal of deals) account.add(new Option(deal.name));
function answer(){
  const deal = deals[account.selectedIndex];
  byId('answer').textContent = deal[question];
  byId('quote').textContent = 'From the call · “'+deal.quote+'”';
  for (const button of prompts) button.setAttribute('aria-pressed',button.dataset.answer===question);
}
function render(){
  const matches = deals.filter(d => [d.stage,d.owner,d.source].every((v,i)=>!filters[i].selectedIndex || filters[i].value===v));
  if(matches.length && !matches.includes(deals[account.selectedIndex])) account.selectedIndex=deals.indexOf(matches[0]);
  byId('total').textContent = matches.length ? matches.length+' of 4 deals · '+matches.filter(d=>!d.booked).length+' without a booked next step' : 'No matches. Reset the filters to see all deals.';
  byId('inspect').hidden = !matches.length;
  byId('rows').replaceChildren(...matches.map(d=>{
    const row=document.createElement('button');
    row.setAttribute('aria-pressed',d===deals[account.selectedIndex]);
    for(const text of [d.name,d.stage+' · '+d.owner+' · '+d.source,'Target close in '+d.days+' days',d.booked?'Next step booked':'No next step booked']){
      const cell=document.createElement('span');
      cell.textContent=text;
      row.append(cell);
    }
    row.onclick=()=>{account.selectedIndex=deals.indexOf(d);render();byId('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
    return row;
  }));
  byId('inspect').textContent='Review '+account.value+' in DealBot ↓';
  answer();
}
function clearFilters(){for(const filter of filters) filter.selectedIndex=0}
for(const filter of filters) filter.onchange=render;
byId('reset').onclick=()=>{clearFilters();account.selectedIndex=0;question='risk';render()};
account.onchange=()=>{clearFilters();render()};
for(const button of prompts) button.onclick=()=>{question=button.dataset.answer;answer()};
render();
