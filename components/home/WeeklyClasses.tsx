import { ArrowUpRight, CalendarDays } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { RecordingList } from "./RecordingList";

const playlist = "PLfIlsCvqStgDPAuO_y_Ipis2umJBSGiJQ";

function Jukebox() {
  return (
    <span aria-hidden="true" className="jukebox">
      <span className="jukebox-slot">
        <span className="jukebox-disc" />
      </span>
      <svg className="jukebox-notes" viewBox="0 0 336 320" fill="currentColor">
        <path d="M0 0h5v4h5v4h4v6H9v-4H5v14H1v3h-9v-3h-3v-6h3v-3h8Z" />
        <path d="M0 0l23-5v25h-3v3h-9v-3H8v-6h3v-3h7V3L5 6v19H2v3h-9v-3h-3v-6h3v-3h7Z" />
        <path d="M0 0h5v4h5v4h4v6H9v-4H5v14H1v3h-9v-3h-3v-6h3v-3h8Z" />
      </svg>
    </span>
  );
}

export function WeeklyClasses() {
  return (
    <section className="weekly-classes" aria-labelledby="weekly-title">
      <div className="wrap weekly-inner">
        <div className="weekly-invite">
          <h2 id="weekly-title" className="section-title">Weekly classes &amp; events</h2>
          <p>Every week we have guests come to our voice channels to talk about their work. Join us live and ask your questions. Missed it? We record sessions so you can watch them later.</p>
          <a className="inline-link" href={siteConfig.discordInviteUrl} target="_blank" rel="noreferrer">
            <CalendarDays size={17} /> Find the next event on Discord <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="class-recordings">
          <div className="section-heading">
            <h3 id="recordings-title">Past recordings</h3>
            <a className="inline-link full-playlist" href={`https://www.youtube.com/playlist?list=${playlist}`} target="_blank" rel="noreferrer">
              <Jukebox />
              YouTube playlist <ArrowUpRight size={16} />
            </a>
          </div>
          <a className="skip-link" href="#community">Skip recordings</a>
          <RecordingList playlist={playlist} />
        </div>
      </div>
    </section>
  );
}
