import { useState } from 'react'
import productLogo from '../../../assets/dot-matrix/dashboard/product-logo.svg'
import PublisherLogo from './PublisherLogo'
import santaWave from '../../../assets/pixel-art/dashboard/santa-wave.png'
import cozySanta from '../../../assets/pixel-art/tasks-empty/cozy-santa.png'
import snowmanNoResults from '../../../assets/pixel-art/tasks-empty/snowman-no-results.png'
import iconSearch from '../../../assets/pixel-art/tasks-empty/icon-search.svg'
import iconSort from '../../../assets/pixel-art/tasks-empty/icon-sort.svg'
import iconFilter from '../../../assets/pixel-art/tasks-empty/icon-filter.svg'
import iconMore from '../../../assets/pixel-art/tasks-empty/icon-more.svg'
import iconClose from '../../../assets/pixel-art/tasks-empty/icon-close.svg'
import iconDashboard from '../../../assets/dot-matrix/dashboard/icon-dashboard.svg'
import iconTasks from '../../../assets/dot-matrix/dashboard/icon-tasks.svg'
import iconInbox from '../../../assets/dot-matrix/dashboard/icon-inbox.svg'
import iconArticle from '../../../assets/dot-matrix/dashboard/icon-article.svg'
import iconIssues from '../../../assets/dot-matrix/dashboard/icon-issues.svg'
import iconUpload from '../../../assets/dot-matrix/dashboard/icon-upload.svg'
import iconBell from '../../../assets/dot-matrix/dashboard/icon-bell.svg'
import iconInfo from '../../../assets/dot-matrix/dashboard/icon-info.svg'
import iconChevron from '../../../assets/dot-matrix/dashboard/icon-chevron.svg'
import iconArrowUp from '../../../assets/dot-matrix/dashboard/icon-arrow-up.svg'
import publisherMark from '../../../assets/dot-matrix/dashboard/publisher-emblem.png'
import snowflakeBg from '../../../assets/dot-matrix/dashboard/snowflake-bg.png'
import snowGlow from '../../../assets/dot-matrix/dashboard/snow-glow.svg'
import christmasHeaderSvg from '../../../assets/dot-matrix/dashboard/christmas-header.svg?raw'
import InteractiveGarland from './InteractiveGarland'
import { DashboardSnowfall } from './DashboardGarland'
import iconInsights from '../../../assets/dot-matrix/insights/icon-insights.svg'
import iconInsightsIdle from '../../../assets/dot-matrix/insights/icon-insights-idle.svg'
import sparkle16 from '../../../assets/dot-matrix/insights/sparkle-16.svg'
import betaBadge from '../../../assets/dot-matrix/insights/beta-badge.svg'
import InsightsView from './InsightsView'
import chartBarDec from '../../../assets/dot-matrix/dashboard/chart-bar-dec.svg'
import chartBarJan from '../../../assets/dot-matrix/dashboard/chart-bar-jan.svg'
import chartBarFeb from '../../../assets/dot-matrix/dashboard/chart-bar-feb.svg'
import legend1 from '../../../assets/dot-matrix/dashboard/legend-1.svg'
import legend2 from '../../../assets/dot-matrix/dashboard/legend-2.svg'
import legend3 from '../../../assets/dot-matrix/dashboard/legend-3.svg'
import legend4 from '../../../assets/dot-matrix/dashboard/legend-4.svg'
import legend5 from '../../../assets/dot-matrix/dashboard/legend-5.svg'
import legend6 from '../../../assets/dot-matrix/dashboard/legend-6.svg'
import legend7 from '../../../assets/dot-matrix/dashboard/legend-7.svg'
import milestoneBars from '../../../assets/dot-matrix/dashboard/milestone-bars.svg'
import milestoneGrid from '../../../assets/dot-matrix/dashboard/milestone-grid.svg'
import './DashboardShell.css'

const ChristmasHeaderArt = () => (
  <>
    <DashboardSnowfall />
    <InteractiveGarland
      svg={christmasHeaderSvg}
      className="dm-dash__header-art"
      artClassName="dm-dash__header-art-svg"
      dotSpacing={4.8}
      dotDiameter={1.76}
    />
  </>
)

const NAV_ITEMS: {
  id: string
  label: string
  icon: string
  activeIcon?: string
  beta?: boolean
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: iconDashboard },
  {
    id: 'insights',
    label: 'Insights',
    icon: iconInsightsIdle,
    activeIcon: iconInsights,
    beta: true,
  },
  { id: 'tasks', label: 'My Tasks', icon: iconTasks },
  { id: 'conversations', label: 'Conversations', icon: iconInbox },
  { id: 'articles', label: 'Articles', icon: iconArticle },
  { id: 'issues', label: 'Issues', icon: iconIssues },
]

const ISSUE_CARDS = [
  { label: 'TOTAL', value: '6' },
  { label: 'With TNQ', value: '5' },
  {
    label: 'Pending on PUBLISHER',
    value: '1',
    badge: { text: '1 Delayed', tone: 'danger' as const },
  },
]

const ARTICLE_CARDS = [
  {
    label: 'TOTAL',
    value: '100',
    trend: { text: '+ 10%', note: 'from last month', tone: 'success' as const },
  },
  { label: 'WITH TNQ', value: '46' },
  { label: 'PENDING ON PUBLISHER', value: '34' },
  {
    label: 'WITH AUTHOR',
    value: '20',
    badge: { text: '1 Delayed', tone: 'danger' as const },
  },
]

const STAGE_LEGEND = [
  { label: 'Graphics', icon: legend1 },
  { label: 'Copyediting', icon: legend2 },
  { label: 'Copyediting Review', icon: legend3 },
  { label: 'Author Proof Review', icon: legend4 },
  { label: 'PE Review', icon: legend5 },
  { label: 'Revises', icon: legend6 },
  { label: 'PAP', icon: legend7 },
] as const

const CHART_ROWS = [
  { month: 'December', bar: chartBarDec },
  { month: 'January', bar: chartBarJan },
  { month: 'February', bar: chartBarFeb },
] as const

const AXIS_TICKS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]

const MILESTONE_LABELS = [
  'Graphics',
  'Copyediting',
  'Copyediting Review',
  'Author Proof Review',
  'PE Review',
  'Revises',
  'PAP',
] as const

function FilterButton({
  label,
  value,
  compact = false,
}: {
  label: string
  value: string
  compact?: boolean
}) {
  return (
    <button
      type="button"
      className={`dm-dash__filter${compact ? ' dm-dash__filter--compact' : ''}`}
    >
      <span className="dm-dash__filter-label">{label}:</span>
      <span className="dm-dash__filter-value">{value}</span>
      <img src={iconChevron} alt="" width={16} height={16} />
    </button>
  )
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="dm-dash__section-heading">
      <h2 className="dm-dash__section-title">{title}</h2>
      <img src={iconInfo} alt="" width={16} height={16} />
    </div>
  )
}

type DashboardShellProps = {
  decoration?: 'pixel-christmas'
  view?: 'dashboard' | 'tasks-empty' | 'tasks-no-results'
  onNavigate?: (pageId: string) => void
}

export default function DashboardShell({
  decoration,
  view = 'dashboard',
  onNavigate,
}: DashboardShellProps) {
  const isTasksEmpty = view === 'tasks-empty'
  const isTasksNoResults = view === 'tasks-no-results'
  const isTasksView = isTasksEmpty || isTasksNoResults
  const [activeNavId, setActiveNavId] = useState<string>(
    isTasksView ? 'tasks' : 'dashboard',
  )
  const isInsightsView = activeNavId === 'insights'

  const handleNavClick = (itemId: string) => {
    setActiveNavId(itemId)
    if (itemId === 'dashboard' && onNavigate) {
      onNavigate('dashboard')
      return
    }
    if (itemId === 'tasks' && onNavigate && !isTasksView) {
      onNavigate('tasks-empty')
    }
  }

  return (
    <div className={`dm-dash${isTasksView && !isInsightsView ? ' dm-dash--tasks-empty' : ''}`}>
      <header className="dm-dash__top">
        {decoration === 'pixel-christmas' ? (
          <img
            className="dm-dash__logo"
            src={productLogo}
            alt="Publisher Central"
            width={125}
            height={36}
          />
        ) : (
          <PublisherLogo width={125} className="dm-dash__logo" />
        )}

        <div className="dm-dash__top-actions">
          <div className="dm-dash__quick-menus">
            <button type="button" className="dm-dash__upload">
              <img src={iconUpload} alt="" width={20} height={20} />
              <span>Upload Manuscript</span>
            </button>

            <button
              type="button"
              className="dm-dash__icon-btn"
              aria-label="Notifications"
            >
              <img src={iconBell} alt="" width={24} height={24} />
            </button>
          </div>

          <div className="dm-dash__profile-chip">
            <span className="dm-dash__publisher-logo" aria-hidden="true">
              <img
                className="dm-dash__publisher-mark"
                src={publisherMark}
                alt=""
              />
            </span>
            <div className="dm-dash__avatar" aria-label="Profile">
              JD
            </div>
          </div>
        </div>
      </header>

      <div className="dm-dash__body">
        <aside className="dm-dash__sidebar">
          <nav className="dm-dash__nav" aria-label="Main">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`dm-dash__nav-item${activeNavId === item.id ? ' is-active' : ''}`}
                aria-current={activeNavId === item.id ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
              >
                <img
                  src={activeNavId === item.id && item.activeIcon ? item.activeIcon : item.icon}
                  alt=""
                  width={20}
                  height={20}
                />
                {item.beta ? (
                  <span className="dm-dash__nav-label">
                    <span>{item.label}</span>
                    <img
                      className="dm-dash__nav-sparkle"
                      src={sparkle16}
                      alt=""
                      width={16}
                      height={16}
                    />
                    <img
                      className="dm-dash__nav-beta"
                      src={betaBadge}
                      alt="Beta"
                      width={24}
                      height={13}
                    />
                  </span>
                ) : (
                  <span>{item.label}</span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <main
          className={`dm-dash__main${
            (!isTasksView || isInsightsView) && decoration !== 'pixel-christmas'
              ? ' dm-dash__main--garland'
              : ''
          }${isInsightsView ? ' dm-dash__main--insights' : ''}`}
        >
          {isInsightsView ? (
            <>
              {decoration === 'pixel-christmas' ? (
                <div className="dm-dash__winter" aria-hidden="true">
                  <img className="dm-dash__snow" src={snowflakeBg} alt="" />
                </div>
              ) : (
                <ChristmasHeaderArt />
              )}
              <InsightsView />
            </>
          ) : isTasksView ? (
            <>
              <div className="dm-dash__tasks-head">
                <div className="dm-dash__tasks-title-row">
                  <h1 className="dm-dash__tasks-title">My Tasks</h1>
                  <img src={iconInfo} alt="" width={16} height={16} />
                </div>

                <div className="dm-dash__tasks-tabs" role="tablist" aria-label="Task types">
                  <button
                    type="button"
                    className="dm-dash__tasks-tab is-active"
                    role="tab"
                    aria-selected="true"
                  >
                    Articles
                  </button>
                  <button
                    type="button"
                    className="dm-dash__tasks-tab"
                    role="tab"
                    aria-selected="false"
                  >
                    Conversations
                  </button>
                </div>
              </div>

              <div className="dm-dash__tasks-toolbar-block">
                <div className="dm-dash__tasks-toolbar">
                  <div className="dm-dash__tasks-search" aria-hidden="true">
                    <img src={iconSearch} alt="" width={16} height={16} />
                    <span>Search</span>
                  </div>
                  <div className="dm-dash__tasks-actions">
                    <button type="button" className="dm-dash__tasks-tool">
                      <img src={iconSort} alt="" width={20} height={20} />
                      <span>Sort</span>
                    </button>
                    <button type="button" className="dm-dash__tasks-tool">
                      <img src={iconFilter} alt="" width={20} height={20} />
                      <span>Filter</span>
                    </button>
                    <button
                      type="button"
                      className="dm-dash__tasks-more"
                      aria-label="More options"
                    >
                      <img src={iconMore} alt="" width={20} height={20} />
                    </button>
                  </div>
                </div>

                {isTasksNoResults ? (
                  <div className="dm-dash__tasks-chips">
                    <button type="button" className="dm-dash__tasks-chip">
                      <span className="dm-dash__tasks-chip-label">
                        Journal ID:
                      </span>
                      <span className="dm-dash__tasks-chip-value">ASA, ASG</span>
                      <img src={iconClose} alt="" width={16} height={16} />
                    </button>
                  </div>
                ) : null}
              </div>

              {isTasksNoResults ? (
                <div className="dm-dash__tasks-empty">
                  <img
                    className="dm-dash__tasks-empty-art"
                    src={snowmanNoResults}
                    alt=""
                    width={274}
                    height={183}
                  />
                  <div className="dm-dash__tasks-empty-copy">
                    <p className="dm-dash__tasks-empty-title">
                      No matching results
                    </p>
                    <p className="dm-dash__tasks-empty-sub">
                      500 results hidden by filters
                    </p>
                  </div>
                  <button
                    type="button"
                    className="dm-dash__tasks-empty-cta dm-dash__tasks-empty-cta--outline"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="dm-dash__tasks-empty">
                  <img
                    className="dm-dash__tasks-empty-art"
                    src={cozySanta}
                    alt=""
                    width={274}
                    height={183}
                  />
                  <div className="dm-dash__tasks-empty-copy">
                    <p className="dm-dash__tasks-empty-title">All caught up!</p>
                    <p className="dm-dash__tasks-empty-sub">
                      There are currently no article related tasks assigned to
                      you.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="dm-dash__tasks-empty-cta"
                    onClick={() => onNavigate?.('dashboard')}
                  >
                    Navigate to Dashboard
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
          <div className="dm-dash__winter" aria-hidden="true">
            <img
              className="dm-dash__snow-glow"
              src={snowGlow}
              alt=""
              width={1068}
              height={292}
            />
            {decoration === 'pixel-christmas' ? (
              <img
                className="dm-dash__snow"
                src={snowflakeBg}
                alt=""
              />
            ) : null}
          </div>

          {decoration === 'pixel-christmas' ? null : (
            <ChristmasHeaderArt />
          )}

          {decoration === 'pixel-christmas' ? (
            <img
              className="dm-dash__pixel-santa"
              src={santaWave}
              alt=""
              width={200}
              height={87}
              aria-hidden="true"
            />
          ) : null}

          <div className="dm-dash__greeting">
            <h1 className="dm-dash__hello">Hey Kate,</h1>
            <p className="dm-dash__sub">
              Your production overview and performance trends.
            </p>
          </div>

          <div className="dm-dash__sections">
            <section className="dm-dash__section dm-dash__section--tight">
              <div className="dm-dash__section-bar">
                <SectionTitle title="Live Issues" />
                <FilterButton label="Journal" value="All" />
              </div>

              <div className="dm-dash__cards dm-dash__cards--3">
                {ISSUE_CARDS.map((card) => (
                  <article key={card.label} className="dm-dash__card">
                    <div className="dm-dash__card-head">
                      <span className="dm-dash__card-label">{card.label}</span>
                      <span className="dm-dash__card-link">View</span>
                    </div>
                    <div className="dm-dash__card-value-row">
                      <span className="dm-dash__card-value">{card.value}</span>
                      {card.badge ? (
                        <span className="dm-dash__badge dm-dash__badge--danger">
                          {card.badge.text}
                        </span>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="dm-dash__section dm-dash__section--trend">
              <div className="dm-dash__trend-head">
                <SectionTitle title="Trend Over Time" />
                <div className="dm-dash__trend-meta">
                  <p className="dm-dash__trend-copy">
                    Displaying the trend for{' '}
                    <strong>288 articles</strong> from ACC to PAP over the past
                    three months
                  </p>
                  <div className="dm-dash__trend-filters">
                    <FilterButton
                      label="Time"
                      value="Last 3 months"
                      compact
                    />
                    <FilterButton label="Journal" value="All" compact />
                  </div>
                </div>
              </div>

              <div className="dm-dash__trend-panel">
                <div className="dm-dash__tat-stack">
                  <div className="dm-dash__tat-card is-active">
                    <div className="dm-dash__tat-label">
                      <span>Median tat</span>
                      <img src={iconInfo} alt="" width={16} height={16} />
                    </div>
                    <div className="dm-dash__tat-body">
                      <div className="dm-dash__tat-value">
                        <span className="dm-dash__tat-number">15</span>
                        <span className="dm-dash__tat-unit">Days</span>
                      </div>
                      <div className="dm-dash__tat-trend">
                        <span className="dm-dash__badge dm-dash__badge--success">
                          - 6.3%
                          <img
                            className="dm-dash__arrow-down"
                            src={iconArrowUp}
                            alt=""
                            width={12}
                            height={12}
                          />
                        </span>
                        <span className="dm-dash__tat-note">
                          from last 3 months
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="dm-dash__tat-card">
                    <div className="dm-dash__tat-label">
                      <span>Average TAT</span>
                      <img src={iconInfo} alt="" width={16} height={16} />
                    </div>
                    <div className="dm-dash__tat-body">
                      <div className="dm-dash__tat-value">
                        <span className="dm-dash__tat-number">22</span>
                        <span className="dm-dash__tat-unit">Days</span>
                      </div>
                      <div className="dm-dash__tat-trend">
                        <span className="dm-dash__badge dm-dash__badge--success">
                          - 5.4%
                          <img
                            className="dm-dash__arrow-down"
                            src={iconArrowUp}
                            alt=""
                            width={12}
                            height={12}
                          />
                        </span>
                        <span className="dm-dash__tat-note">
                          from last 3 months
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="dm-dash__stage-chart">
                  <div className="dm-dash__stage-title">
                    <span>Stage Wise Article TAT</span>
                    <img src={iconInfo} alt="" width={16} height={16} />
                  </div>

                  <div className="dm-dash__stage-body">
                    <div className="dm-dash__stage-months">
                      {CHART_ROWS.map((row) => (
                        <span key={row.month}>{row.month}</span>
                      ))}
                    </div>

                    <div className="dm-dash__stage-plot">
                      <div className="dm-dash__stage-bars">
                        {CHART_ROWS.map((row) => (
                          <img
                            key={row.month}
                            className="dm-dash__stage-bar"
                            src={row.bar}
                            alt=""
                            width={581}
                            height={12}
                          />
                        ))}
                      </div>
                      <div className="dm-dash__stage-axis">
                        {AXIS_TICKS.map((tick) => (
                          <span key={tick}>{tick}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="dm-dash__stage-legend">
                    {STAGE_LEGEND.map((item) => (
                      <span key={item.label} className="dm-dash__legend-item">
                        <img src={item.icon} alt="" width={9} height={9} />
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="dm-dash__section dm-dash__section--tight">
              <div className="dm-dash__section-bar">
                <SectionTitle title="Live articles" />
                <FilterButton label="Journal" value="All" />
              </div>

              <div className="dm-dash__articles-block">
                <div className="dm-dash__cards dm-dash__cards--4">
                  {ARTICLE_CARDS.map((card) => (
                    <article key={card.label} className="dm-dash__card">
                      <div className="dm-dash__card-head">
                        <span className="dm-dash__card-label">{card.label}</span>
                        <span className="dm-dash__card-link">View</span>
                      </div>
                      <div className="dm-dash__card-value-row">
                        <span className="dm-dash__card-value">{card.value}</span>
                        {card.trend ? (
                          <span className="dm-dash__inline-trend">
                            <span className="dm-dash__badge dm-dash__badge--success">
                              {card.trend.text}
                              <img
                                src={iconArrowUp}
                                alt=""
                                width={12}
                                height={12}
                              />
                            </span>
                            <span className="dm-dash__tat-note">
                              {card.trend.note}
                            </span>
                          </span>
                        ) : null}
                        {card.badge ? (
                          <span className="dm-dash__badge dm-dash__badge--danger">
                            {card.badge.text}
                          </span>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>

                <div className="dm-dash__milestone">
                  <div className="dm-dash__stage-title">
                    <span>Milestone wise Articles</span>
                    <img src={iconInfo} alt="" width={16} height={16} />
                  </div>

                  <div className="dm-dash__milestone-plot">
                    <div className="dm-dash__milestone-labels">
                      {MILESTONE_LABELS.map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>

                    <div className="dm-dash__milestone-chart">
                      <img
                        className="dm-dash__milestone-grid"
                        src={milestoneGrid}
                        alt=""
                        aria-hidden="true"
                      />
                      <img
                        className="dm-dash__milestone-bars"
                        src={milestoneBars}
                        alt=""
                        width={831}
                        height={204}
                      />
                      <div className="dm-dash__milestone-axis">
                        {AXIS_TICKS.map((tick) => (
                          <span key={tick}>{tick}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
