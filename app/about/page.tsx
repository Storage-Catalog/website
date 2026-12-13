import Image from "next/image";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ArchiveFilterLink } from "@/components/ui/ArchiveFilterLink";
import { archive } from "@/lib/localCatalog";
import { computeAuthorCounts } from "@/lib/filtering";
import { normalize } from "@/lib/utils/strings";
import { HeaderBar } from "@/components/layout/HeaderBar";
import { Footer } from "@/components/layout/Footer";
import { siteConfig } from "@/lib/siteConfig";
import type { Metadata } from "next";
import { PageJsonLd } from "@/components/seo/PageJsonLd";
import { createAboutPageJsonLd } from "@/lib/jsonLd";

type Person = {
  name: string;
  role: string;
  iconSrc: string;
  iconAlt?: string;
  note?: string;
};

const aboutTitle = `About · ${siteConfig.siteName}`;
const aboutDescription = "Meet the Storage Catalog team, previous leaders, and read the community constitution.";

export const metadata: Metadata = {
  title: aboutTitle,
  description: aboutDescription,
  metadataBase: new URL(siteConfig.siteUrl),
  openGraph: {
    title: aboutTitle,
    description: aboutDescription,
    url: `/about/`,
    images: [
      {
        url: `/banner.webp`
      },
    ]
  },
  twitter: {
    card: "summary",
    title: aboutTitle,
    description: aboutDescription,
    images: ["/banner.webp"]
  },
};

const ceo: Person = {
  name: "TisUnfortunate",
  role: "2026 Chief Executive Officer",
  iconSrc: "/staff/TisUnfortunate.png",
  iconAlt: "TisUnfortunate profile picture",
};

const board: Person[] = [
  {
    name: "51Mayday",
    role: "Board",
    iconSrc: "/staff/51Mayday.png",
    iconAlt: "51Mayday profile picture",
  },
  {
    name: "Jaexyn",
    role: "Board",
    iconSrc: "/staff/Jaexyn.png",
    iconAlt: "Jaexyn profile picture",
  },
  {
    name: "ValBlaze",
    role: "Board",
    iconSrc: "/staff/ValBlaze.png",
    iconAlt: "ValBlaze profile picture",
  }
];

const staff: Person[] = [
  {
    name: "Rechenmaschine",
    role: "Moderator",
    iconSrc: "/staff/Rechen.png",
    iconAlt: "Rechenmaschine profile picture",
  },
  {
    name: "Pocket",
    role: "Moderator",
    iconSrc: "/staff/Pocket.png",
    iconAlt: "Pocket profile picture",
  },
  {
    name: "Kenny",
    role: "Moderator",
    iconSrc: "/staff/Kenny.png",
    iconAlt: "Kenny profile picture",
  },
  {
    name: "Giannis",
    role: "Moderator",
    iconSrc: "/staff/Giannis.png",
    iconAlt: "Giannis profile picture",
  },
  {
    name: "La Fantasma",
    role: "Editor",
    iconSrc: "/staff/LaFantasma.webp",
    iconAlt: "La Fantasma",
  },
  {
    name: "Hi!?",
    role: "Editor",
    iconSrc: "/staff/Hi.png",
    iconAlt: "Hi!? profile picture",
  }
];

const previousLeaders: Person[] = [
  {
    name: "Andrews54757",
    role: "Founder, 2025 Administrator, IT Department",
    iconSrc: "/staff/Andrews.png",
    iconAlt: "Andrews54757 profile picture",
  },
];

const constitutionSections = [
  {
    heading: "Preamble",
    body: [
      "The Constitution of the Minecraft Storage Catalog is a living document that outlines the core governance of the Storage Catalog community. This document shall be the supreme law of the community and will be the foundation upon which all other laws and policies are built.",
    ],
  },
  {
    heading: "Article I: Membership",
    body: [
      "Membership in the Storage Catalog is open to all individuals, defined as those who have joined the Storage Catalog Discord server, excluding bots and those who have been banned from the server. Members are entitled to all rights and privileges outlined in this Constitution.",
    ],
  },
  {
    heading: "Article II: Purpose",
    body: [
      "The purpose of the Storage Catalog is to provide a welcoming and inclusive community for all individuals interested in Minecraft storage technology. The Storage Catalog shall provide a platform for members to share knowledge, collaborate on projects, and engage in discussions related to Minecraft storage technology. The Storage Catalog shall also be responsible for organizing events, maintaining resources, and promoting the growth of the community.",
    ],
  },
  {
    heading: "Article III: Leadership Structure",
    body: [
      "In the interest of maintaining a fair and community-driven governance structure, the Storage Catalog shall be led using a system of managed democracy consisting of five branches: the Supreme Council, the Executive, the Board, the Moderators, and the Editorial Branch. Each branch shall have its own responsibilities and powers, as outlined in this Constitution.",
    ],
  },
  {
    heading: "Article IV: The Supreme Council",
    body: [
      "In order to ensure the security and continuing stability of the Storage Catalog, the Supreme Council shall be the highest governing body of the Storage Catalog and shall be given absolute authority over all matters. Members of the Supreme Council shall be appointed by an internal vote, based on their experience and dedication to the storage tech community. The Supreme Council shall have administrative powers over community spaces and all other branches of the Storage Catalog. The Supreme Council promises to operate in a hands-off manner and will only intervene in the event of a crisis or emergency.",
    ],
  },
  {
    heading: "Article V: The Executive Branch",
    body: [
      "The Executive Branch shall be responsible for the administrative operations of the Storage Catalog and shall be led by the Chief Executive Officer (CEO). The CEO shall be given administrative powers over community spaces. They are responsible for the overall direction and vision of the Storage Catalog. The CEO shall be appointed by general election and shall serve a term of one year.",
    ],
  },
  {
    heading: "Article VI: The Board",
    body: [
      "The Board shall be responsible for the acquisition and management of resources for the Storage Catalog. This shall include the management of funds, the acquisition of people, and the allocation of resources to various projects and initiatives. The Board shall consist of up to five members and shall embody harmony. Each member shall be appointed by the Executive Branch. Once appointed, Board members shall serve until they resign or are removed by a general referendum.",
      "Board Powers: The Board shall be responsible for the management of funds and shall have the power to allocate resources to various projects and initiatives with a majority vote. The Board shall also have the power to create and dissolve positions within the Storage Catalog with a majority vote, except for the positions outlined in this Constitution.",
    ],
  },
  {
    heading: "Article VII: The Moderators",
    body: [
      "The Moderators shall be responsible for the day-to-day operations of the Storage Catalog and shall be appointed or removed by the board. Moderators shall be responsible for moderating community spaces, organizing events, and maintaining resources.",
      "Moderator Powers: The Moderators shall embody flexibility, and be responsible for the health of discussion in community spaces. Moderators shall have the power to time out members who violate the rules and delete spam messages. The moderators shall also have the power to manage the editorial branch, including the appointment and removal of editors.",
    ],
  },
  {
    heading: "Article VIII: The Editorial Branch",
    body: [
      "The Editorial Branch is responsible for curating content for Storage Catalog archives. This shall include the tagging of posts, and reviewing and editing of posts for official publication. The Editorial Branch shall be based on a meritocratic system, with members being selected based on their contributions to the community.",
      "Editorial Powers: The Editorial Branch shall have total control over the content of the Storage Catalog archives and shall have the power to approve or reject posts for official publication at the end of the year. The Editors may also set guidelines for the submission of posts and may request revisions from authors. Editors who are inactive for more than three months shall be retired at the discretion of the moderators.",
    ],
  },
];

const aboutJsonLd = createAboutPageJsonLd({
  path: "/about/",
  title: aboutTitle,
  description: aboutDescription,
  imagePath: "/banner.webp",
  members: [ceo, ...board, ...staff, ...previousLeaders].map((person) => ({
    name: person.name,
    role: person.role,
  })),
});

const groups = [
  { name: "CEO", people: [ceo] },
  { name: "Board of Directors", people: board },
  { name: "Staff", people: staff },
  { name: "Previous leaders", people: previousLeaders },
];
const counts = computeAuthorCounts(archive.posts);

function TeamMember({ person }: { person: Person }) {
  const count = counts[normalize(person.name)];
  return (
    <li className="team-member">
      {person.iconSrc ? (
        <Image src={person.iconSrc} alt="" width={46} height={46} />
      ) : (
        <span className="team-initials" aria-hidden="true">
          {person.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("")}
        </span>
      )}
      <div>
        <strong>{person.name}</strong>
        <p>{person.role}</p>
        {person.note && <p>{person.note}</p>}
        {!!count && (
          <ArchiveFilterLink field="authors" value={person.name}>
            {count} {count === 1 ? "design" : "designs"} <ArrowRight size={13} />
          </ArchiveFilterLink>
        )}
      </div>
    </li>
  );
}

export default function AboutPage() {
  return (
    <>
      <PageJsonLd data={aboutJsonLd} />
      <HeaderBar />
      <main id="main" className="info-page about-page">
        <header className="info-heading">
          <h1>The Storage Catalog team</h1>
          <p>The community elects its leaders each year to keep the Storage Catalog a welcoming space for everyone.</p>
          <a className="inline-link" href="#constitution">Read the constitution <ArrowDown size={15} /></a>
        </header>
        {groups.map(group => (
          <section className="team-group" key={group.name}>
            <h2>{group.name}</h2>
            <ul>
              {group.people.map(person => <TeamMember key={person.name} person={person} />)}
            </ul>
          </section>
        ))}

        <section id="constitution" className="constitution">
          <div>
            <h2>Constitution</h2>
            <nav aria-label="Constitution sections">
              {constitutionSections.map(({ heading }, i) => (
                <a href={`#section-${i}`} key={heading}>{heading.split(": ").at(-1)}</a>
              ))}
            </nav>
          </div>
          <div>
            {constitutionSections.map(({ heading, body }, i) => (
              <article key={heading} id={`section-${i}`}>
                <h3>{heading}</h3>
                {body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              </article>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
