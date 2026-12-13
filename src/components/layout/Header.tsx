import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon, ThemeToggle } from "@/components/ui";
import { ApplyButton } from "@/components/shortlist/Apply";
import { ShortlistCount } from "@/components/shortlist/ShortlistControls";
import { getCollegeIndex } from "@/lib/api";
import { AccountButton } from "./AccountButton";
import { CategoryNav } from "./CategoryNav";
import { MegaMenu } from "./MegaMenu";
import { SearchBox } from "./SearchBox";
import { ShareButton } from "./ShareButton";
import s from "./Header.module.css";

export function Logo() {
  return (
    <Link href="/" className={s.logo} aria-label="FormPoint home">
      {/* "P" mark: rounded P with a blue bar in its bowl and a blue point. */}
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden className={s.mark}>
        <path fillRule="evenodd" d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z" />
        <rect x="9" y="9.75" width="7" height="4" rx="2" className={s.blue} />
        <circle cx="24.5" cy="26" r="3.5" className={s.blue} />
      </svg>
      <span className={s.word}>FormPoint<i className={s.dot} aria-hidden /></span>
    </Link>
  );
}

export async function Header() {
  const index = await getCollegeIndex();
  return (
    <>
      <header className={s.header}>
        <div className={s.row}>
          <Logo />
          <div className={s.search}><SearchBox index={index} /></div>
          <Link href="/colleges" className={s.mSearch} aria-label="Search colleges"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></Link>
          <MegaMenu />
          <ShortlistCount />
          <ThemeToggle />
          <ShareButton className={s.share} />
          <span className={s.divider} aria-hidden />
          <AccountButton className={s.login} />
        </div>
        <CategoryNav>
          <Link href="/rankings"><Icon name="trophy" size={16} style={{ "--ic": "var(--amber)" } as CSSProperties} />Rankings</Link>
          <Link href="/predictor"><Icon name="target" size={16} style={{ "--ic": "#ec4899" } as CSSProperties} />Predictor</Link>
          <Link href="/compare"><Icon name="compare" size={16} style={{ "--ic": "#14b8a6" } as CSSProperties} />Compare</Link>
          <Link href="/shortlist"><Icon name="check" size={16} style={{ "--ic": "var(--red)" } as CSSProperties} />Applications</Link>
          <Link href="/profile"><Icon name="user" size={16} style={{ "--ic": "var(--blue)" } as CSSProperties} />My profile</Link>
          <Link href="/wallet"><Icon name="wallet" size={16} style={{ "--ic": "var(--green)" } as CSSProperties} />Wallet</Link>
        </CategoryNav>
      </header>
    </>
  );
}
