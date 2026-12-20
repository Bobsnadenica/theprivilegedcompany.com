import { ArrowLeft, ArrowRight, Download, HelpCircle, Play, Users, X } from "lucide-react";
import { useRef, useState } from "react";
import { t, useLanguage } from "./i18n";

export function LanguageSwitch() {
  const [language, setLanguage] = useLanguage();
  return <div className="language-switch" role="group" aria-label={t("Language")}>
    <button type="button" lang="en" aria-label="English" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
    <button type="button" lang="bg" aria-label="Български" aria-pressed={language === "bg"} onClick={() => setLanguage("bg")}>БГ</button>
  </div>;
}

function Portraits() {
  return (
    <div className="portrait" aria-hidden="true">
      <svg viewBox="0 0 560 560" className="marquee">
        <defs>
          <linearGradient id="brass" x2="0" y2="1">
            <stop stopColor="#f8d993"/><stop offset=".52" stopColor="#a07c43"/><stop offset=".9" stopColor="#b99455" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#brass)">
          <path d="M37 510V255a243 216 0 0 1 486 0v255M44 510V255a236 209 0 0 1 472 0v255" />
          <path d="M56 510V255a224 197 0 0 1 448 0v255" strokeDasharray="1 6" strokeWidth="3" />
          {Array.from({length: 33}, (_,i) => <path key={i} d="M280 263V64" opacity=".23" transform={`rotate(${(i-16)*5.5} 280 263)`}/>)}
        </g>
        <path d="m280 12 23 30-23 27-23-27Z" fill="#121e19" stroke="#d7ae6a"/>
        <path d="m280 21 3 16 11 5-11 3-3 15-3-15-11-3 11-5Z" fill="#f3cf86"/>
      </svg>
      <div className="dealer left"/><div className="dealer right"/><div className="dealer middle"/>
      <div className="fan">
        {["K","Q","A"].map((rank,i) => <div key={rank} className="illustrated-card">
          <span>{rank}<b>{["♣","♦","♠"][i]}</b></span>
          <svg viewBox="0 0 100 130">
            <g fill="none" stroke="#aa7d3a" strokeWidth=".8">
              <path d="M50 4 95 65 50 126 5 65Z M50 10 90 65 50 120 10 65Z"/>
              <ellipse cx="50" cy="65" rx="33" ry="43" strokeDasharray="1 3" />
            </g>
            {i===2 ? <path d="M50 31C40 47 23 56 23 70c0 16 17 20 25 8l-7 17h18l-7-17c8 12 25 8 25-8 0-14-17-23-27-39Z" fill="currentColor"/> :
            <g fill="currentColor"><path d="m21 49 17 12 12-24 12 24 17-12-9 30H30Zm10 34h38v5H31Z"/><circle cx="50" cy="33" r="3"/><circle cx="20" cy="46" r="3"/><circle cx="80" cy="46" r="3"/><path d="m50 53 5 12-5 9-5-9Z" fill="#ffe2a2"/></g>}
          </svg>
          <span>{rank}<b>{["♣","♦","♠"][i]}</b></span>
        </div>)}
      </div>
    </div>
  );
}

function Friends() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button className="secondary-button friends-open" onClick={()=>dialog.current?.showModal()}><Users size={19}/>{t("Play with friends")}</button>
    <dialog ref={dialog} className="rules-dialog" aria-labelledby="friends-title" onClick={e=>{if(e.target===dialog.current)dialog.current?.close();}}>
      <div className="rules-card">
        <button type="button" className="rules-close" aria-label={t("Close")} onClick={()=>dialog.current?.close()}><X size={20}/></button>
        <p className="eyebrow">{t("Local multiplayer")}</p>
        <h2 id="friends-title">{t("Play with friends")}</h2>
        <p>{t("Download the free game for 2–4 players on the same Wi-Fi. One computer hosts; friends join from their browsers.")}</p>
        <ol className="rules-list">
          <li><a href="https://nodejs.org/en/download" rel="noopener noreferrer" target="_blank">{t("Install Node.js 22 or newer on the host computer.")}</a></li>
          <li>{t("Unzip the game and run start.command (Mac), start.bat (Windows), or bash start.sh (Linux).")}</li>
          <li>{t("Create a room. Send everyone the network address from the launcher and the code from the game.")}</li>
        </ol>
        <p className="rules-note">{t("Setup needs an internet connection. Keep the host running. Voice chat needs localhost or HTTPS.")}</p>
        <a className="primary-button download-game" href="/dev/Russian-roulette/download/liars-deck.zip" download><Download size={18}/>{t("Download free game")} · ZIP</a>
      </div>
    </dialog>
  </>;
}

export function Welcome({onStart,onRules}:{onStart:()=>void;onRules:()=>void}) {
  const [language]=useLanguage();
  const [copied,setCopied]=useState(false);
  const [shareUrl,setShareUrl]=useState("");
  async function share(){
    const url="https://www.theprivilegedcompany.com/share/russian-roulette/?lang="+language;
    try {
      if(navigator.share){await navigator.share({title:t("Liar's Deck"),url});return;}
      await navigator.clipboard.writeText(url);
      setCopied(true); window.setTimeout(()=>setCopied(false),2400);
    }catch(error){
      if((error as Error).name!=="AbortError")setShareUrl(url);
    }
  }
  return <div className="welcome" data-testid="entry-cockpit">
    <header>
      <a className="studio-link" href={`https://www.theprivilegedcompany.com/dev/index.html?lang=${language}`}><ArrowLeft size={17}/>{t("All projects")}</a>
      <div><button className="learn" onClick={onRules}><HelpCircle size={18}/>{t("How to play")}</button><LanguageSwitch/></div>
    </header>
    <section className="poster">
      <div className="welcome-copy">
        <div className="suits" aria-hidden="true">♠ <i>♦</i> ♣ <i>♥</i></div>
        <h1 aria-label={t("Liar's Deck")}>{language==="bg"?"Тесте на":"Liar’s"} <em>{language==="bg"?"блъфа":"Deck"}</em></h1>
        <p>{t("Five cards. Three rivals. Bluff your way to the last seat at the table.")}</p>
      </div>
      <Portraits/>
      <div className="welcome-actions">
        <button className="primary-button solo-demo-button" onClick={onStart} data-testid="play-solo-demo"><Play size={18} fill="currentColor"/>{t("Play against bots")}</button>
        <Friends/>
      </div>
    </section>
    <footer>
      <span>{t("Free · No account or install")}</span>
      {shareUrl ? <input aria-label={t("Share game")} readOnly value={shareUrl} onFocus={e=>e.target.select()}/> :
        <button onClick={share} aria-live="polite">{t(copied?"Copied":"Share game")}<ArrowRight size={16}/></button>}
    </footer>
  </div>;
}
