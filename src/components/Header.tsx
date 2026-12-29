import { Icon } from './Icon'

export function Header() {
  return <header className="site-header">
    <div className="header-inner">
      <div className="brand">
        <span className="brand-mark"><Icon name="brand" /></span>
        <span className="brand-name">FileSure</span>
        <span className="brand-divider" aria-hidden="true">·</span>
        <span className="brand-product">CIN &amp; LLPIN Checker</span>
      </div>
      <div className="offline-note">
        <Icon name="shield" />
        <span><strong>Offline format validation</strong><span className="offline-description">
          No live MCA master data or active-status checks
        </span></span>
      </div>
    </div>
  </header>
}
