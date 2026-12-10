import sparkle20 from '../../../assets/dot-matrix/insights/sparkle-20.svg'
import betaBadge from '../../../assets/dot-matrix/insights/beta-badge.svg'
import iconDownload from '../../../assets/dot-matrix/insights/icon-download.svg'
import iconChevronDown from '../../../assets/dot-matrix/insights/icon-chevron-down.svg'
import arrowUp from '../../../assets/dot-matrix/insights/arrow-up.svg'
import dotAtRisk from '../../../assets/dot-matrix/insights/dot-at-risk.svg'
import dotStable from '../../../assets/dot-matrix/insights/dot-stable.svg'
import dotOnTrack from '../../../assets/dot-matrix/insights/dot-on-track.svg'
import iconInfo20 from '../../../assets/dot-matrix/insights/icon-info-20.svg'
import iconInfo12 from '../../../assets/dot-matrix/insights/icon-info-12.svg'
import iconThumbUp from '../../../assets/dot-matrix/insights/icon-thumb-up.svg'
import iconThumbDown from '../../../assets/dot-matrix/insights/icon-thumb-down.svg'
import iconArrowRight from '../../../assets/dot-matrix/insights/icon-arrow-right.svg'
import './InsightsView.css'

type Flow = { label: string; value: string; change: string; direction: 'up' | 'down' }

const FLOW_GROUPS: { title: string; inflow: Flow; outflow: Flow }[] = [
  {
    title: 'Proofing to Submission',
    inflow: { label: 'Inflow', value: '167', change: '+ 13.3%', direction: 'up' },
    outflow: { label: 'Outflow', value: '173', change: '+ 15%', direction: 'up' },
  },
  {
    title: 'Revisions',
    inflow: { label: 'Inflow', value: '167', change: '-11.3%', direction: 'down' },
    outflow: { label: 'Outflow', value: '173', change: '+ 13.3%', direction: 'up' },
  },
]

const LEGEND = [
  { label: 'At risk', dot: dotAtRisk },
  { label: 'Stable', dot: dotStable },
  { label: 'On track', dot: dotOnTrack },
] as const

type Status = 'at-risk' | 'stable' | 'on-track'

const STATUS_LABEL: Record<Status, string> = {
  'at-risk': 'At risk',
  stable: 'Stable',
  'on-track': 'On track',
}

const INSIGHT_CARDS: {
  title: string
  status: Status
  summary: string
  contributors?: string[]
}[] = [
  {
    title: 'SLA performance',
    status: 'at-risk',
    summary: '8.3% of articles over SLA, 3 workflows over target raises compliance concerns.',
    contributors: ['TNQ 70%', 'AUTHOR 10%', 'PUBLISHER 20%'],
  },
  {
    title: 'Workflow trends',
    status: 'at-risk',
    summary:
      'Copyediting accounts for 38% of the total turnaround time, followed by author proofing at 34%.',
  },
  {
    title: 'Turnaround health',
    status: 'stable',
    summary: 'A high share of articles are within the expected TAT.',
    contributors: ['TNQ 70%', 'AUTHOR 10%', 'PUBLISHER 20%'],
  },
  {
    title: 'Quality index',
    status: 'on-track',
    summary: '8.3% articles approved on first review, efficient editorial workflow.',
  },
]

function FlowCell({ flow, side }: { flow: Flow; side: 'start' | 'end' }) {
  return (
    <div className={`dm-insights__flow-cell dm-insights__flow-cell--${side}`}>
      <span className="dm-insights__flow-label">{flow.label}</span>
      <span className="dm-insights__flow-value">{flow.value}</span>
      <span className="dm-dash__badge dm-dash__badge--success">
        {flow.change}
        <img
          className={flow.direction === 'down' ? 'dm-dash__arrow-down' : undefined}
          src={arrowUp}
          alt=""
          width={12}
          height={12}
        />
      </span>
    </div>
  )
}

export default function InsightsView() {
  return (
    <div className="dm-insights">
      <div className="dm-insights__head">
        <div className="dm-insights__title-row">
          <h1 className="dm-insights__title">
            Insights
            <img src={sparkle20} alt="" width={20} height={20} />
            <img className="dm-insights__beta" src={betaBadge} alt="Beta" width={24} height={13} />
          </h1>
          <button type="button" className="dm-insights__download">
            <img src={iconDownload} alt="" width={20} height={20} />
            <span>Download Report</span>
          </button>
        </div>

        <div className="dm-insights__period-row">
          <p className="dm-insights__period">
            Insights based on activity from Feb 8, 2026 to Mar 10, 2026 (30 Days)
          </p>
          <button type="button" className="dm-dash__filter">
            <span className="dm-dash__filter-label">Time Period:</span>
            <span className="dm-dash__filter-value">Last 30 days</span>
            <img src={iconChevronDown} alt="" width={16} height={16} />
          </button>
        </div>
      </div>

      <div className="dm-insights__body">
        <div className="dm-insights__flows-row">
          <div className="dm-insights__flows">
            {FLOW_GROUPS.map((group) => (
              <div key={group.title} className="dm-insights__flow-group">
                <p className="dm-insights__flow-title">{group.title}</p>
                <div className="dm-insights__flow-pair">
                  <FlowCell flow={group.inflow} side="start" />
                  <FlowCell flow={group.outflow} side="end" />
                </div>
              </div>
            ))}
          </div>

          <ul className="dm-insights__legend" aria-label="Status key">
            {LEGEND.map((item) => (
              <li key={item.label}>
                <img src={item.dot} alt="" width={7} height={7} />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="dm-insights__cards">
          {INSIGHT_CARDS.map((card) => (
            <article key={card.title} className="dm-insights__card" tabIndex={0}>
              <div className="dm-insights__card-top">
                <div className="dm-insights__card-head">
                  <h2 className="dm-insights__card-title">
                    {card.title}
                    <img src={iconInfo20} alt="" width={20} height={20} />
                  </h2>
                  <div className="dm-insights__feedback">
                    <button type="button" className="dm-insights__feedback-btn" aria-label="Helpful">
                      <img src={iconThumbUp} alt="" width={20} height={20} />
                    </button>
                    <button
                      type="button"
                      className="dm-insights__feedback-btn"
                      aria-label="Not helpful"
                    >
                      <img src={iconThumbDown} alt="" width={20} height={20} />
                    </button>
                  </div>
                </div>

                <div className="dm-insights__status-row">
                  <span className={`dm-insights__status dm-insights__status--${card.status}`}>
                    {STATUS_LABEL[card.status]}
                  </span>
                  <span className="dm-insights__confidence">
                    Confidence:
                    <strong>High</strong>
                    <img src={iconInfo12} alt="" width={12} height={12} />
                  </span>
                </div>

                <p className="dm-insights__summary">{card.summary}</p>
              </div>

              <div className="dm-insights__card-foot">
                {card.contributors ? (
                  <div className="dm-insights__contributors">
                    <span>Contributors</span>
                    <span className="dm-insights__contributor-chip">
                      {card.contributors.map((name, index) => (
                        <span key={name} className="dm-insights__contributor">
                          {index > 0 ? (
                            <span className="dm-insights__divider" aria-hidden="true">
                              |
                            </span>
                          ) : null}
                          {name}
                        </span>
                      ))}
                    </span>
                  </div>
                ) : null}
                <a className="dm-insights__know-how" href="#" onClick={(e) => e.preventDefault()}>
                  Know How
                  <img src={iconArrowRight} alt="" width={16} height={16} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>

      <p className="dm-insights__disclaimer">
        AI can make mistakes. Please double-check responses.
      </p>
    </div>
  )
}
