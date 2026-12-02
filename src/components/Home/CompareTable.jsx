// src/components/Home/CompareTable.jsx
// "What happens to a call nobody can pick up": CloseDesk vs. an answering service vs.
// voicemail. Shared by the homepage (#compare) and /closedesk-vs-answering-service,
// so the comparison is worded the same on both (answer engines quote tables like this).
export const COMPARE_ROWS = [
  ["Who answers", "AI, in seconds", "A person, after a hold", "Nobody"],
  ["Covers", "Phone, chat and messaging", "Phone only", "One channel"],
  ["Qualifies the job", "Issue, urgency, location", "Reads a generic script", "No"],
  ["An hour later", "Booked, or tech already rolling", "A message to call back", "A customer who hired someone else"],
  ["Your setup work", "One call. We build it.", "You write the scripts", "None"],
];

export default function CompareTable({ caption }) {
  return (
    <div className="tablewrap">
      <table className="cmp">
        {caption ? <caption className="visually-hidden">{caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col"></th>
            <th scope="col" className="us">CloseDesk</th>
            <th scope="col">Answering service</th>
            <th scope="col">Voicemail or contact form</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE_ROWS.map(([label, us, service, voicemail]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="us">{us}</td>
              <td className="them">{service}</td>
              <td className="them">{voicemail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
