import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  CreditCard,
  FileText,
  Plug,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AREAS, type Area, type Catalog } from '@zaafhub/shared';

const icons = {
  documents: FileText,
  billing: CreditCard,
  accounts: ClipboardList,
  operations: Plug,
  mobile: Smartphone,
  assistant: Sparkles,
};

export function Workspace({ catalog }: { catalog: Catalog }) {
  return (
    <>
      <div className="page-heading">
        <h1>Northstar service activity</h1>
        <p>Browse records from storefront, account and operations services.</p>
      </div>
      <div className="cases">
        {AREAS.map((area) => {
          const Icon = icons[area.id as keyof typeof icons];
          return (
            <a key={area.id} className="case-card" href={`#/workspace/${area.id}`}>
              <span className="icon-tile">
                <Icon size={17} />
              </span>
              <h2>{area.name}</h2>
              <p>{area.description}</p>
              <div className="case-meta footer">
                <span>Open workspace</span>
                <ArrowRight size={15} />
              </div>
            </a>
          );
        })}
      </div>
      <section className="panel spacious workspace-summary">
        <h2>Review progress</h2>
        <p>
          {catalog.findings.length} of {catalog.tasks.length} findings recorded.
        </p>
        <a className="btn secondary" href="#/scoreboard">
          Open scoreboard
        </a>
      </section>
    </>
  );
}

export function WorkspaceArea({ area, catalog }: { area: Area; catalog: Catalog }) {
  const [showActivity, setShowActivity] = useState(false);
  const [selected, setSelected] = useState<number>();
  const records = area.caseIds
    .map((id) => catalog.tasks.find((task) => task.id === id))
    .filter((task) => task !== undefined);
  const changed = new Set(catalog.findings.map((item) => item.taskId));
  return (
    <>
      <a className="backlink" href="#/workspace">
        <ArrowLeft size={16} /> Service activity
      </a>
      <div className="page-heading">
        <h1>{area.name}</h1>
        <p>{area.description}</p>
      </div>
      <div className="track-tabs" aria-label="Area view">
        <button
          className={!showActivity ? 'selected' : ''}
          aria-pressed={!showActivity}
          onClick={() => setShowActivity(false)}
        >
          Overview
        </button>
        <button
          className={showActivity ? 'selected' : ''}
          aria-pressed={showActivity}
          onClick={() => setShowActivity(true)}
        >
          Activity
        </button>
      </div>
      {!showActivity ? (
        <>
          <div className="score-table">
            <table>
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Owner</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {area.items.map(([name, owner, status], index) => (
                  <tr key={name}>
                    <td>
                      <button type="button" className="link-button" onClick={() => setSelected(index)}>
                        {name}
                      </button>
                    </td>
                    <td>{owner}</td>
                    <td>{status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected !== undefined && (
            <section className="panel spacious workspace-summary" aria-label="Record details">
              <h2>{area.items[selected][0]}</h2>
              <p>
                Owner: {area.items[selected][1]} · Status: {area.items[selected][2]}
              </p>
              <button className="btn secondary" onClick={() => setShowActivity(true)}>
                View service activity
              </button>
            </section>
          )}
        </>
      ) : (
        <section className="panel spacious">
          <h2>Service activity</h2>
          <p>Open a record to inspect its allocation, routing or processing controls.</p>
          <ul className="activity-list">
            {records.map((task) => (
              <li key={task.id}>
                <a href={`#/case/${task.id}`}>
                  <span>{task.asset}</span>
                  <span>
                    {changed.has(task.id) ? 'Reviewed' : 'View record'} <ArrowRight size={14} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
