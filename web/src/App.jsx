import {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Chess} from 'chess.js';
import {openings} from './openings.js';
import Board, {Piece} from './Board.jsx';

let audio;
function playSound() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const time = audio.currentTime;
  tone.frequency.setValueAtTime(520,time);
  tone.frequency.exponentialRampToValueAtTime(130,time+0.055);
  gain.gain.setValueAtTime(0.105,time);
  gain.gain.exponentialRampToValueAtTime(0.001,time+0.08);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(time+0.08);
}

function Icon({name}) {
  return <svg className="icon" aria-hidden="true"><use href={'icons.svg#' + name}/></svg>;
}

function Control({name, label, ...props}) {
  return <button {...props} aria-label={label} title={label}><Icon name={name}/></button>;
}

function Side({side}) {
  return <><Piece id={side+'p'} className="pawn"/>{side === 'w' ? 'За білих' : 'За чорних'}</>;
}

const pages = [
  ['trainer','target','Тренажер'],
  ['library','library-big','Дебюти'],
  ['stats','chart-no-axes-column','Прогрес']
];

function Header({view, show, prefs, toggle}) {
  const dialog = useRef();
  return <>
    <header><div className="bar">
      <button className="brand" onClick={() => show('trainer')} aria-label="Tempo — до тренажера">
        <Piece id="bn" className="logo"/>Tempo
      </button>
      <nav aria-label="Головне меню">
        {pages.map(([id,icon,text]) => <button key={id} onClick={() => show(id)}
          className={view===id ? 'active' : ''}><Icon name={icon}/>{text}</button>)}
      </nav>
      <div className="options">
        <Control className="round" name={prefs.audio ? 'volume-2' : 'volume-x'}
          label={prefs.audio ? 'Вимкнути звук' : 'Увімкнути звук'} onClick={() => toggle('audio')}/>
        <Control className="round" name="settings-2" label="Налаштування" onClick={() => dialog.current.showModal()}/>
      </div>
    </div></header>
    <dialog ref={dialog}>
      <div className="dialogTitle"><h2>Налаштування</h2>
        <Control className="round" name="x" label="Закрити" onClick={() => dialog.current.close()}/>
      </div>
      {Object.entries({coords:'Координати дошки',dots:'Можливі ходи',audio:'Звук ходів'}).map(([id,label]) =>
        <label key={id}>{label}<input type="checkbox" checked={prefs[id]} onChange={() => toggle(id)}/></label>)}
      <a href="credits.txt" target="_blank" rel="noopener">Автори та ліцензії</a>
    </dialog>
  </>;
}

function Library({choose}) {
  return <section id="library">
    <h1>Бібліотека дебютів</h1>
    {['w','b'].map(side => <div key={side}>
      <h2><Side side={side}/></h2>
      <div className="tiles">
        {openings.filter(o => o.side === side).map(o => <button key={o.id} className="tile" onClick={() => choose(o)}>
          <img src={'scene'+o.id+'.webp'} alt=""/><strong>{o.title}</strong>
        </button>)}
      </div>
    </div>)}
  </section>;
}

function Stats({choose, records}) {
  return <section id="stats">
    <h1>Мій прогрес</h1>
    <p>Завершені тренування зберігаються в цьому браузері.</p>
    <div id="records">
      {openings.map(o => {
        const r = records[o.id];
        return <button key={o.id} className="row" onClick={() => choose(o)}>
          <img src={'scene'+o.id+'.webp'} alt=""/>
          <strong>{o.title}<small>Вивчення · {r?.learn || 0}　Практика · {r?.practice || 0}　Без помилок і підказок · {r?.perfect || 0}</small></strong>
          <Icon name="chevron-right"/>
        </button>;
      })}
    </div>
  </section>;
}

function Trainer({lesson, prefs, practice, restart, showLibrary, complete, visible}) {
  // Black lessons begin immediately after White's first move.
  const offset = lesson.side === 'b' ? 1 : 0;
  const [ply,setPly] = useState(offset);
  const [cursor,setCursor] = useState(offset);
  const [flipped,flip] = useState(Boolean(offset));
  const [hint,setHint] = useState(false);
  const [assisted,setAssisted] = useState(false);
  const [mistakes,setMistakes] = useState(0);
  const [feedback,setFeedback] = useState(null);
  const {moves,tips} = lesson;
  const game = useMemo(() => new Chess(moves[cursor-1]?.after), [cursor,moves]);
  const review = cursor < ply;
  const done = ply === moves.length;
  const waiting = !done && moves[ply].color !== lesson.side;
  const completed = Math.ceil((ply-offset)/2);
  const total = tips.length;

  function jump(index) {
    setCursor(index);
    setFeedback(null);
    setHint(false);
  }

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setPly(ply+1);
      setCursor(ply+1);
      if (prefs.audio && visible) playSound();
    },450);
    return () => clearTimeout(timer);
  },[ply,waiting,prefs.audio,visible]);

  function attempt(from,to) {
    const target = moves[ply];
    if (target.from !== from || target.to !== to) {
      const move = game.moves({square:from,verbose:true}).find(m => m.to === to);
      setMistakes(n => n+1);
      let text = move ? move.san + ' — допустимий хід, але ця лінія має інше продовження.' :
        'Звідси так ходити не можна. Вибери фігуру й перевір доступні поля.';
      if (lesson.id === 0 && ply === 4 && move?.san === 'Bb5') {
        text = 'Слон на b5 веде до Іспанської партії. В Італійській слон одразу атакує f7.';
      }
      setFeedback({square:to,text});
      return;
    }
    if (prefs.audio) playSound();
    if (ply+1 === moves.length) complete(!assisted && !mistakes);
    setPly(ply+1);
    jump(ply+1);
  }

  let heading, copy, action;
  if (review) {
    heading = cursor ? 'Позиція після ' + moves[cursor-1].san : 'Початкова позиція';
    copy = moves.slice(0,cursor).map((m,i) => (i%2 ? '' : (i/2+1)+'. ') + m.san).join(' ');
    action = 'Повернутися до гри';
  } else if (done) {
    heading = <><Icon name="trophy"/>Лінію пройдено!</>;
    copy = `Правильних ходів — ${total}. Помилок — ${mistakes}. ` +
      (practice ? (assisted ? 'Спробуй ще раз без підказок.' : 'Ти пройшов усю лінію без підказок.') : 'Тепер спробуй зіграти з пам’яті.');
    action = practice ? 'Повторити' : 'Перейти до практики';
  } else if (waiting) {
    heading = 'Правильно!';
    copy = 'Суперник відповідає…';
    action = 'Підказка';
  } else {
    const teach = !practice || hint;
    heading = teach ? <>Зіграй <mark>{moves[ply].san}</mark></> : 'Знайди наступний хід';
    copy = teach ? tips[completed] : 'Згадай продовження цієї лінії. Суперник відповість автоматично.';
    if (feedback) {
      heading = <span className="mistake">Спробуй ще раз</span>;
      copy = feedback.text;
    }
    action = <><Icon name="lightbulb"/>{hint ? 'Сховати підказку' : 'Підказка'}</>;
  }

  function handleAction() {
    if (review) return jump(ply);
    if (done) return restart(true);
    setAssisted(true);
    setHint(!hint);
    setFeedback(null);
  }

  return <section id="trainer" hidden={!visible} aria-label="Тренажер">
    <div className="play">
      <Board key={cursor} game={game} previous={moves[cursor-1]} guide={hint && moves[ply]}
        prefs={prefs} flipped={flipped} playable={!review && !waiting && !done}
        feedback={feedback} attempt={attempt} clearFeedback={() => setFeedback(null)}/>
      <div className="tools">
        <strong id="turn"><span className={'disc '+game.turn()}/>
          {review ? 'Перегляд' : done ? 'Завершено' : waiting ? 'Хід суперника' : 'Твій хід'}
        </strong>
        <div className="history">
          <Control name="skip-back" label="На початок" disabled={!cursor || waiting} onClick={() => jump(0)}/>
          <Control name="chevron-left" label="Попередній хід" disabled={!cursor || waiting} onClick={() => jump(cursor-1)}/>
          <Control name="chevron-right" label="Наступний хід" disabled={!review} onClick={() => jump(cursor+1)}/>
          <Control name="skip-forward" label="До поточної позиції" disabled={!review} onClick={() => jump(ply)}/>
        </div>
        <Control name="repeat-2" label="Перевернути дошку" id="flip" onClick={() => flip(!flipped)}/>
      </div>
    </div>
    <article>
      <div className="landscape"><img src={'scene'+lesson.id+'.webp'} alt=""/><span id="side"><Side side={lesson.side}/></span></div>
      <div className="lesson">
        <h1><button id="choose" title="Вибрати дебют" onClick={showLibrary}>{lesson.title}<Icon name="chevron-down"/></button></h1>
        <div className="modes">
          {[false,true].map(mode => <button key={String(mode)} className={practice===mode?'active':''}
            aria-pressed={practice===mode} onClick={() => { if (mode!==practice) restart(mode); }}>
            <Icon name={mode?'target':'book-open'}/>{mode?'Практика':'Вивчення'}
          </button>)}
        </div>
        <div className="progress">
          <strong>{done ? 'Лінію пройдено' : 'Хід ' + Math.min(completed+1,total) + ' з ' + total}</strong>
          <span id="percent">{Math.round(100*completed/total)}%</span>
        </div>
        <div id="steps">{tips.map((_,i) => <span key={i} className={i<completed?'complete':''}/>)}</div>
        <div id="instruction" aria-live="polite"><h2>{heading}</h2><p>{copy}</p></div>
        <div className="actions">
          <button id="hint" className="primary" disabled={waiting} onClick={handleAction}>{action}</button>
          <Control name="rotate-ccw" id="restart" label="Почати спочатку" onClick={() => restart(practice)}/>
        </div>
      </div>
    </article>
  </section>;
}

const storageKey = 'tempo-v1';
function loadPrefs() {
  const defaults = {coords:true,dots:true,audio:true,records:{}};
  try { return {...defaults, ...JSON.parse(localStorage.getItem(storageKey))}; }
  catch { return defaults; }
}

function App() {
  const [view,setView] = useState('trainer');
  const [lesson,setLesson] = useState(openings[0]);
  const [practice,setPractice] = useState(false);
  const [session,setSession] = useState(0);
  const [prefs,setPrefs] = useState(loadPrefs);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(prefs)); }
    catch { /* Storage disabled. Retain session progress in React state. */ }
  },[prefs]);

  function show(page) {
    setView(page);
    window.scrollTo(0,0);
  }
  function choose(opening) {
    setLesson(opening);
    show('trainer');
  }
  function toggle(id) {
    if (id==='audio' && !prefs.audio) playSound();
    setPrefs({...prefs,[id]:!prefs[id]});
  }
  function complete(perfect) {
    const record = {...(prefs.records[lesson.id] ?? {learn:0,practice:0,perfect:0})};
    if (practice) {
      record.practice++;
      if (perfect) record.perfect++;
    } else record.learn++;
    setPrefs({...prefs, records:{...prefs.records,[lesson.id]:record}});
  }
  function restart(mode) {
    setPractice(mode);
    setSession(n => n+1);
  }
  return <>
    <Header view={view} show={show} prefs={prefs} toggle={toggle}/>
    <main>
      <Trainer key={lesson.id+'-'+session} visible={view==='trainer'} lesson={lesson} prefs={prefs}
        practice={practice} restart={restart} showLibrary={() => show('library')} complete={complete}/>
      {view==='library' && <Library choose={choose}/>}
      {view==='stats' && <Stats choose={choose} records={prefs.records}/>}
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
