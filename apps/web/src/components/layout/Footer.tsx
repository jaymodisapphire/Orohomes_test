import { Instagram, Linkedin, Youtube } from 'lucide-react';
import { Link } from 'react-router';
import { OroLogo } from '@/components/shared/Brand';
import { useSiteConfig } from '@/features/cms/use-site-config';

export function Footer() {
  const { config } = useSiteConfig();

  return (
    <footer
      className="text-emerald-50"
      style={{ backgroundColor: config.brand.footerBgColor }}
    >
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-4 sm:items-center">
          <div className="space-y-1.5">
            <OroLogo
              inverted
              primaryWord={config.brand.primaryWord}
              secondaryWord={config.brand.secondaryWord}
            />
            <p className="text-xs text-emerald-100/80">{config.brand.tagline}</p>
            <p className="text-[11px] text-emerald-200/70">{config.footer.cityNotice}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:col-span-2">
            <ul className="space-y-2">
              <li><Link to="/search?category=boys" className="hover:text-white transition">{config.footer.col1Boys}</Link></li>
              <li><Link to="/search?category=girls" className="hover:text-white transition">{config.footer.col1Girls}</Link></li>
              <li><Link to="/search?category=co_living" className="hover:text-white transition">{config.footer.col1Unisex}</Link></li>
            </ul>
            <ul className="space-y-2">
              <li><Link to="/assistance" className="hover:text-white transition">{config.footer.col2Assist}</Link></li>
              <li><Link to="/owner" className="hover:text-white transition">{config.footer.col2Owner}</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">{config.footer.col2Admin}</Link></li>
            </ul>
          </div>

          <div className="flex items-center gap-2.5 sm:justify-end">
            {[
              { icon: Instagram, label: 'Instagram' },
              { icon: Linkedin, label: 'LinkedIn' },
              { icon: Youtube, label: 'YouTube' },
            ].map((s) => (
              <a
                key={s.label}
                href={`#${s.label.toLowerCase()}`}
                aria-label={s.label}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0A4D2B] transition hover:bg-emerald-100"
              >
                <s.icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-white/15 pt-4 text-center text-[11px] text-emerald-100/80">
          {config.brand.copyrightText}
        </div>
      </div>
    </footer>
  );
}
