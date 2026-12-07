import { ArrowLeftRight } from "lucide-react";
import { SchemeRow, columnHeaders, kiswahiliSubjects } from "@/data/curriculum";
import { RESOURCE_ATTRIBUTION } from "@/utils/resourceLicense";

interface SchemePreviewProps {
  rows: SchemeRow[];
  subject: string;
  grade: string;
  strand: string;
}

const SchemePreview = ({ rows, subject, grade, strand }: SchemePreviewProps) => {
  const isSw = kiswahiliSubjects.includes(subject);
  const headers = isSw ? columnHeaders.sw : columnHeaders.en;

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h3 className="font-serif text-lg font-bold text-foreground">
          {isSw ? "Mpango wa Kazi" : "Scheme of Work"}
        </h3>
        <p className="text-sm text-muted-foreground">
          {grade} — {subject} — {strand}
        </p>
        <p className="text-xs text-muted-foreground">
          {isSw ? "Mtaala wa CBC - KICD Kenya" : "CBC Curriculum — KICD Kenya"}
        </p>
        <p className="text-xs text-muted-foreground">{RESOURCE_ATTRIBUTION}</p>
      </div>

      <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground sm:hidden" aria-hidden="true">
        More columns <ArrowLeftRight className="h-3.5 w-3.5" />
      </p>

      <div className="w-full rounded-lg border border-border">
        <div
          className="overflow-x-auto overflow-y-hidden overscroll-x-contain pb-2 scheme-table-scroll touch-pan-x"
          role="region"
          aria-label="Scheme table; scroll horizontally to view all columns"
          tabIndex={0}
        >
          <table className="min-w-[1400px] w-full text-sm">
            <thead>
              <tr>
                {headers.map((h, index) => (
                  <th
                    key={h}
                    className={`bg-primary px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-primary-foreground ${index === 0 ? "sticky left-0 z-20 w-14 min-w-14 max-w-14" : index === 1 ? "sticky left-14 z-20 w-14 min-w-14 max-w-14" : ""}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-card" : "bg-muted/50"}>
                  <td className={`sticky left-0 z-10 w-14 min-w-14 max-w-14 px-3 py-2 text-xs align-top border-b border-border font-medium ${i % 2 === 0 ? "bg-card" : "bg-muted/50"}`}>{row.week}</td>
                  <td className={`sticky left-14 z-10 w-14 min-w-14 max-w-14 px-3 py-2 text-xs align-top border-b border-border ${i % 2 === 0 ? "bg-card" : "bg-muted/50"}`}>{row.lesson}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border min-w-[120px] font-medium">{row.strand}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border min-w-[130px]">{row.subStrand}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border whitespace-pre-line min-w-[220px]">{row.specificLearningOutcome}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border whitespace-pre-line min-w-[220px]">{row.learningExperiences}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border whitespace-pre-line min-w-[150px]">{row.keyInquiryQuestion}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border min-w-[150px]">{row.learningResources}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border min-w-[120px]">{row.assessmentMethods}</td>
                  <td className="px-3 py-2 text-xs align-top border-b border-border min-w-[60px]">{row.reflection}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SchemePreview;
