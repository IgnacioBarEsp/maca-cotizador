# residency-thesis Specification

## Purpose
Escribir el reporte final de residencia como una tesis que cumpla el Anexo XXVIII del TecNM y su rúbrica, un capítulo por ciclo SDD aprobado por el residente, con fuentes verificadas, sin datos privados de MACA y con problemas, objetivos e hipótesis trazables a la evidencia del proyecto.
## Requirements
### Requirement: Thesis structure follows the official final report format

The residency thesis SHALL cover every item of the TecNM final report structure (Anexo XXVIII) and SHALL map each item to a chapter and to its weight in the evaluation rubric (Anexo XXX) in the thesis plan.

#### Scenario: A reviewer checks rubric coverage
- **WHEN** a reviewer compares the thesis plan with Anexo XXVIII
- **THEN** each of its items 1 to 18 appears in at least one chapter or section of the plan
- **AND** the plan shows the rubric points of each graded item.

#### Scenario: Chapter I is checked against its rubric items
- **WHEN** chapter I is reviewed
- **THEN** it contains the introduction, the problems to solve in priority order, the general and specific objectives, and the justification
- **AND** it contains the background, research questions, problem definition, delimitation, hypotheses and limitations of the reference thesis.

### Requirement: Chapters advance one approved SDD cycle at a time

Each thesis chapter SHALL be written in its own SDD change. That change SHALL include source verification and an independent adversarial review, and the next chapter SHALL NOT be proposed until the owner approves the current one.

#### Scenario: A chapter is ready to archive
- **WHEN** the chapter change reaches the archive gate
- **THEN** the issue records the owner's approval of the chapter text
- **AND** every Blocker and Major found by the adversarial review is fixed.

#### Scenario: The owner requests changes
- **WHEN** the owner rejects or amends a chapter draft
- **THEN** the change stays active
- **AND** the next chapter is not proposed until the amended chapter is approved.

### Requirement: Only verified sources are cited

Every external claim in the thesis SHALL carry an APA 7 citation whose reference appears in the reference list. Each reference SHALL record what was read and where the cited data appears. Figures that come only from secondary summaries SHALL NOT be cited.

#### Scenario: A statistic appears in the text
- **WHEN** a chapter states a number taken from an external source
- **THEN** the number matches the primary source at the page or section recorded in the verification table.

#### Scenario: A reference was verified only by its bibliographic record
- **WHEN** a source was confirmed by its record or abstract but not read in full
- **THEN** the verification table marks it as pending full reading
- **AND** the text uses it only for claims stated in its abstract or record.

#### Scenario: A reference is unused
- **WHEN** a reference in the list is not cited in any chapter
- **THEN** the verification table names the chapter that will use it, or the reference is removed before the final document.

### Requirement: Thesis text protects MACA's private data

The versioned thesis SHALL NOT contain names of MACA's people, customer data, prices, recipes or account identifiers. It SHALL refer to people by role. The only exception is the acknowledgements, which MAY name the two florists by first name only, by decision of the author. Surnames and every other real name SHALL be inserted only into the delivered document, from a private file outside version control.

#### Scenario: A chapter mentions the business owners
- **WHEN** the text refers to the owner or the partner of the business
- **THEN** it uses their role and not their name.

#### Scenario: A chapter cites MACA's own material
- **WHEN** the text relies on MACA's audios, videos, spreadsheet or interviews
- **THEN** it cites them as personal communication or through the sanitized repository evidence
- **AND** quotes no price, recipe quantity or customer detail.

#### Scenario: A reviewer looks for names outside the acknowledgements
- **WHEN** a reviewer searches the thesis chapters and annexes for the florists' first names
- **THEN** the names appear only in the acknowledgements
- **AND** no surname appears anywhere in the repository.

### Requirement: Problems, objectives and hypotheses trace to project evidence

Chapter I SHALL prioritize the problems with an explicit criterion traced to the process evidence. It SHALL state measurable specific objectives, and hypotheses that name their variables and indicators.

#### Scenario: A problem is listed
- **WHEN** a problem appears in the prioritized table
- **THEN** it shows its frequency, impact, priority and supporting evidence.

#### Scenario: A hypothesis is evaluated at the end of the project
- **WHEN** the results chapter has the complete pairs that the protocol of chapter I requires
- **THEN** exactly one of the research, null and alternative hypotheses holds under the decision rule defined in chapter I
- **AND** the rule uses the measurements and the protocol named in chapter I.

#### Scenario: The measurement was cancelled before the comparison
- **WHEN** the timing was cancelled without complete pairs
- **THEN** the results chapter states that the hypothesis was not contrasted
- **AND** it states neither the research, the null nor the alternative hypothesis as holding, and claims no time saving.

#### Scenario: An objective is checked for completion
- **WHEN** a reviewer checks a specific objective
- **THEN** the objective traces to at least one prioritized problem
- **AND** has an indicator and the evidence that will show it.

### Requirement: Chapter II describes the company, its process and the resident's position

The thesis SHALL include a chapter II that covers item 6 of Anexo XXVIII: the company, its products and services, location and market, organization and roles, the current quoting and ordering process, the problem in that context, the sector, the area of intervention and the resident's position. Data that only the company can confirm SHALL be written without that data until the company confirms it.

#### Scenario: A reviewer checks chapter II against its rubric item
- **WHEN** a reviewer reads chapter II
- **THEN** it describes the company, its current process and the sector with cited sources
- **AND** it states the area of intervention and the resident's position, with the institution, the degree and the advisors.

#### Scenario: The company has not confirmed a fact
- **WHEN** chapter II needs a fact that only the company can give, such as its founding year or its written mission
- **THEN** the text states that the project sources do not record it
- **AND** the version with that fact is applied only after the company confirms it.

### Requirement: The registered title is not stated as confirmed without the internal advisor

Repository documents other than the printed thesis SHALL NOT state that the registered project title is kept with the multiplatform scope until the internal advisor confirms it, and SHALL state that it is pending that confirmation. The printed thesis SHALL use the registered title without notes addressed to the advisor or the author.

#### Scenario: A reader looks for the title status
- **WHEN** a reader checks the decisions, the guides or the thesis plan
- **THEN** each one says that keeping the registered title is pending the internal advisor's confirmation
- **AND** none says that it is already confirmed.

#### Scenario: The advisor reads chapter I
- **WHEN** the advisor reads the scope of chapter I or the residency data of chapter II
- **THEN** the registered title appears without a note asking for the advisor's confirmation.

### Requirement: Chapter III presents the theoretical foundations and every tool with its source

The thesis SHALL include a chapter III that covers item 10 of Anexo XXVIII: the foundations of the system and each chosen tool with what it is, its origin when a verified source supports it, and why it was chosen, with the versions taken from the product manifests.

#### Scenario: A reviewer checks a tool in chapter III
- **WHEN** a reviewer reads the section of a tool in chapter III
- **THEN** it states what the tool is and why the project chose it, citing the decision or the ADR section that supports the choice
- **AND** its version in Table 3.1 matches the product `package.json`.

### Requirement: The theoretical framework neither reproduces company data nor claims legal compliance

Chapter III SHALL NOT reproduce the company's reference factors, prices or recipes, and SHALL NOT state that the system complies with the personal data protection law; it SHALL present the project decisions only as technical support for the principles of that law.

#### Scenario: A reader looks for the company's factors or a compliance claim
- **WHEN** a reader searches chapter III for the reference factors or for a statement of legal compliance
- **THEN** the factors are referred to only through the decision that records them
- **AND** the data protection section cites the articles it paraphrases without claiming compliance.

### Requirement: Chapter IV describes the method, the procedure and the validation with project evidence

The thesis SHALL include a chapter IV that covers item 11 of Anexo XXVIII: the development method, the procedure followed for each change, the management and evidence tools, the schedule and the validation strategy. Every statement about the project SHALL point to the decision, archived change or evidence that supports it.

#### Scenario: A reviewer checks how a change was carried out
- **WHEN** a reviewer reads the procedure of a change in chapter IV
- **THEN** the chapter shows the steps from the issue to the merge with a real archived change as the example
- **AND** each step names the artifact or the evidence where it can be checked.

### Requirement: The methodology separates what was done from what is scheduled

Chapter IV SHALL present the session with the florists, the pilot and the training as scheduled activities until they happen, SHALL present a cancelled activity as cancelled with its decision, and SHALL NOT state real hours or measured results that are not recorded in the evidence.

#### Scenario: A reader looks for the results of the session with the florists
- **WHEN** a reader searches chapter IV for the times measured with the florists or for the real hours of the residency
- **THEN** the chapter states that the timing was cancelled on 11 December 2026 (D-052) and that what was obtained belongs to chapter VI
- **AND** it describes the private hours log without giving invented figures.

### Requirement: Chapter V describes system development with traceable evidence

The thesis SHALL include an indexed chapter V titled “Desarrollo del sistema”. It SHALL cover requirements, architecture, the data model, experience design, and implementation blocks under item 12 of Anexo XXVIII. Its project claims SHALL name their supporting decisions, specifications, or evidence and identify relevant limitations.

#### Scenario: A reader checks how an implementation was validated
- **WHEN** a reader checks a claim about an implemented feature
- **THEN** the chapter identifies its evidence and the scope of the reported verification

#### Scenario: An approved design or unmerged implementation is described
- **WHEN** only a design decision or an unmerged implementation can be verified
- **THEN** the chapter distinguishes design approval from programming and branch evidence from integration
- **AND** it marks E1, G1, and real-percentage naming as partial and the 134-A redesign as pending programming at the stated cutoff

### Requirement: Chapter V preserves privacy and discloses missing figures

The thesis SHALL publish only reviewed, sanitized image derivatives with fictional data. Every published figure SHALL state its title and source. An unavailable figure SHALL remain explicitly pending until it can be reviewed or rendered.

#### Scenario: A reader opens the chapter before layout is complete
- **WHEN** the reader reaches an unavailable figure
- **THEN** the chapter identifies the figure as pending without creating a broken image link

#### Scenario: A figure is prepared for publication
- **WHEN** a figure is reviewed for inclusion
- **THEN** it omits private business values, personal data, and images from the real catalogue
- **AND** its caption identifies the verification environment where relevant

### Requirement: The thesis includes its general introduction, competencies, and glossary

The thesis SHALL index a general introduction describing the project's context, purpose and chapters I–VI, a competency account supported by project evidence, and a glossary of operational and technical language used in chapters I–V.

#### Scenario: A reader opens the thesis index
- **WHEN** the reader follows the overview, competencies and glossary entries
- **THEN** each entry opens its corresponding text, and any pending field validation is described without unsupported results

### Requirement: The thesis can be exported with a neutral cover

The thesis SHALL export reproducibly to DOCX and PDF under the ignored thesis dist directory. An export SHALL preserve chapter order, author-date citations, the reference list and the three paginated indexes. Missing private cover data SHALL show placeholders.

#### Scenario: An author exports chapters I through V without cover data
- **WHEN** the author runs the export using the existing Pandoc and LibreOffice installations
- **THEN** both files contain the five chapters, the three indexes, an abstract placeholder and a cover without real names

### Requirement: The thesis summary states what was built and what is still to be measured

The thesis SHALL include a 200–250 word summary with objective, method, built scope, verified results, conclusion and keywords. It SHALL describe the project, not list pending tasks or internal identifiers. It SHALL state that the quoting time was not compared because the timing was cancelled, and SHALL NOT claim any reduction of time, autonomy, forgotten orders or impact.

#### Scenario: A reader looks for the measured impact in the summary
- **WHEN** a reader looks in the summary for the reduction of quoting time, autonomy, forgotten orders or impact
- **THEN** the summary says that the hypothesis was not contrasted and that the effect of the system remains to be measured
- **AND** it states only technical results backed by evidence, without test counts, evidence keys or issue numbers.

### Requirement: The conclusions answer each specific objective with its evidence

The thesis SHALL include conclusions for each specific objective of chapter I, recommendations and professional experience, linked from the thesis README. Each conclusion SHALL reproduce its objective and cite an evidence file, archived change or pull request, and SHALL NOT claim unmeasured impact.

#### Scenario: A reviewer traces a conclusion to its objective
- **WHEN** a reviewer reads the conclusion of a specific objective
- **THEN** the conclusion opens with the objective as written in section 1.3.2
- **AND** it cites the evidence that supports each claim and names what remains pending.

### Requirement: Chapter IV separates completed activities from programmed activities

The thesis SHALL distinguish completed activities, programmed activities and cancelled activities using the update log, the decisions and archived changes.

#### Scenario: A reader looks for the session with MACA in chapter IV
- **WHEN** a session, pilot, training or MACA measurement lacks execution evidence
- **THEN** chapter IV keeps it labeled as programmed or pending, or as cancelled with the decision that cancelled it
- **AND** completed activities cite their archived changes.

### Requirement: The hypothesis measures the active quoting time in every chapter

Chapter I SHALL define the dependent variable as the active quoting time: with the spreadsheet or the app already open, from the moment the florist finishes reading the request until she obtains the final price in the first four cases, or until the client message is ready to share in the fifth. Chapter I SHALL describe in the past tense the protocol of #23 that was planned, with five cases per florist and method in two rounds recorded in a form and medians over the complete pairs, and SHALL state that the timing was cancelled on 11 December 2026 (D-052). Chapters I and IV SHALL name the same endpoints. The time from receiving the message to sending the price SHALL be reported only as a self-reported complementary indicator, outside the hypothesis.

#### Scenario: A reviewer compares the measurement in chapters I and IV
- **WHEN** a reviewer reads the measurement in section 1.4 and in section 4.7.3
- **THEN** both start the timer when the request has been read and stop it at the final price
- **AND** both stop the fifth case when the client message is ready.

#### Scenario: A reviewer checks the sample size in chapter I
- **WHEN** a reviewer reads the decision rule and the planned measurement in section 1.4
- **THEN** both describe in the past or conditional up to ten cases per method, five per florist, in two rounds recorded in a form
- **AND** neither describes the in-person measurement session that the protocol replaced on 4 December 2026.

#### Scenario: A reviewer checks whether the measurement is still announced
- **WHEN** a reviewer reads sections 1.4, 4.7.3, 4.8.2 and 5.5.13
- **THEN** each one describes the timing in the past or conditional and says that it was cancelled on 11 December 2026
- **AND** none announces the second round or the rest of the baseline as a future activity.

#### Scenario: A reader looks for how long the shop takes to answer
- **WHEN** a reader looks for the response time from the received message to the sent price
- **THEN** chapter I lists it among the complementary indicators as an estimate by the florists that was planned before and after the pilot
- **AND** it attributes the prior estimate to a florist by role, without names or contact data.

### Requirement: The development chapter describes the system at a single stated cut

Chapter V SHALL state its documentary cut date and SHALL NOT present as pending any block whose change was archived and integrated before that date. Each block it adds SHALL cite its evidence file. When a later integrated change replaces a described screen or completes a pending check, chapter V SHALL say so with its date and evidence, and its status SHALL NOT contradict chapter VI. Work that is not yet integrated SHALL NOT be described as done. Chapter VI, the conclusions, Annex E, the general introduction and the summary SHALL name the same cut as chapter V.

#### Scenario: A reviewer checks a block that was integrated after the previous cut
- **WHEN** a block such as prices and discounts or client relationships was integrated before the stated cut
- **THEN** chapter V describes it with its evidence
- **AND** it no longer appears as partial or pending only because of the earlier cut.

#### Scenario: A reviewer compares the status of a check in chapters V and VI
- **WHEN** chapter VI reports a check as passed with fictional data after the cut of chapter V
- **THEN** chapter V names that evidence and only what remains to be done with MACA
- **AND** it does not list the passed check as pending.

#### Scenario: A redesign replaced a screen described in chapter V
- **WHEN** a redesign integrated after the cut changed a described screen
- **THEN** a dated section names the redesign, its evidence and the sections it modifies or replaces.

#### Scenario: A reviewer compares the cut across the thesis
- **WHEN** a reviewer reads the cut date in chapters V and VI, the conclusions, Table E.1, the general introduction and the summary
- **THEN** all of them name the same date
- **AND** the test count in chapter VI comes from a run at that cut.

### Requirement: The results chapter separates verified results from pending measurements

Chapter VI SHALL report technical verification, the comparison with the workshop spreadsheet, interaction cost and the baseline only with figures that have a recorded source and date. The baseline SHALL be presented as the answer of a florist with its date, never as the measurement of a sample. Results that depended on the cancelled timing SHALL be stated as not obtained, with the method that would produce them. Results that depend on the pending training and usability test SHALL carry a visible `[pendiente: …]` mark until they are recorded. The thesis PDF delivered to the institute SHALL contain no `[pendiente de medición: …]` mark, no `[pendiente: …]` mark and no `(por revisar)` mark.

#### Scenario: A reviewer looks for the median quoting time
- **WHEN** the timing was cancelled with fewer complete pairs than the protocol requires
- **THEN** chapter VI reports the recorded times as the answer of one florist, with their date, and reports no median
- **AND** it states that the hypothesis was not contrasted and keeps the method for later work.

#### Scenario: A reviewer looks for the usability result
- **WHEN** the training and its usability test have not happened
- **THEN** chapter VI lists the usability result as pending with a `[pendiente: …]` mark
- **AND** it does not describe the training or the usability test as cancelled.

#### Scenario: The author prepares the final delivery
- **WHEN** the author exports the PDF for Classroom
- **THEN** a search in the PDF for `[pendiente`, which also matches `[pendiente de medición`, and for `(por revisar)` finds no occurrence.

### Requirement: The export follows the ITESZ example layout

The thesis export SHALL follow the layout of the ITESZ example thesis: Letter paper, Arial 12 pt with 1.5 spacing and first-line indentation in the body, every chapter opening on its own page with its centered title, and table and figure captions in 10 pt. Table captions numbered by annex letter SHALL be styled like chapter captions. Citations SHALL remain APA 7. Cover logos SHALL be read only from paths in the private cover file and SHALL NOT be versioned. The Anexos chapter SHALL hold the glossary, SHALL describe each Anexo XXVIII item 17 and 18 document and SHALL mark with `[pendiente: …]` each document that only the author or MACA can provide.

#### Scenario: An author exports with the private cover file
- **WHEN** the cover file names logo images for the cover corners
- **THEN** the PDF cover shows those logos with the labelled cover fields
- **AND** no logo image or personal field is added to the repository.

#### Scenario: A reviewer checks the structure against Anexo XXVIII
- **WHEN** the reviewer looks for items 13, 17 and 18
- **THEN** items 17 and 18 appear with their content or with a description and a `[pendiente: …]` mark
- **AND** item 13 appears only as a statement that it does not apply, because no social activities took place in the company.

#### Scenario: An annex holds a table
- **WHEN** an annex contains a caption such as Tabla E.1
- **THEN** the export styles it as a table caption and lists it in the table index.

### Requirement: The printed thesis reads without unexplained repository jargon

The printed thesis SHALL NOT show code-formatted spans, diagrams drawn with text characters, file paths, command names or change identifiers in its chapters. Diagrams SHALL be images with a numbered caption and a source line, and each English or technical term SHALL be explained in Spanish at its first use or in the glossary. A figure SHALL NOT repeat its alternative text as a second caption under the image.

#### Scenario: A reviewer reads the methodology chapter
- **WHEN** the reviewer reads the cycle of a change and its example specification
- **THEN** the cycle appears as an image captioned Figura 4.1 and the example requirement appears translated into Spanish
- **AND** no obligation keyword appears without its Spanish meaning.

#### Scenario: A reference names a repository file
- **WHEN** a bibliography entry writes a file path between backticks
- **THEN** the printed entry shows the path as plain text.

### Requirement: The conclusions close the general objective and the hypothesis

The conclusions SHALL include a general conclusion that answers the general objective of section 1.3.1, separating what was built and verified from the time reduction, and SHALL NOT declare the hypothesis supported or rejected without the measurement. Future work SHALL name only items recorded in the repository.

#### Scenario: A reviewer reads the general conclusion before the second round
- **WHEN** the second round was not recorded because the timing was cancelled
- **THEN** the general conclusion states that the time objective cannot be declared met and that the hypothesis was not contrasted
- **AND** it names the cancellation decision instead of a pending mark.

#### Scenario: A reviewer checks the status of the timing objective
- **WHEN** a reviewer checks the objective that measures the quoting time after the timing was cancelled
- **THEN** the conclusions and the objectives table of the annexes mark it as not met
- **AND** they keep the protocol, the two baseline times and the reason for the cancellation.

### Requirement: The conclusions answer the research questions

The conclusions SHALL answer each specific research question and the guiding question of section 1.1.2 with recorded evidence, and SHALL state as open every question that depends on a measurement or pilot that has not happened.

#### Scenario: A reviewer looks for the answer to a research question
- **WHEN** a reviewer reads the conclusions after section 1.1.2
- **THEN** each question has an answer that points to the section with its evidence
- **AND** the question about quoting time stays open until it is measured.

### Requirement: Tables and figures are introduced before they appear

Every numbered table and figure SHALL be mentioned in the text before its caption, and every caption SHALL use the same format in all chapters: the number in bold, the title in italics and a note with the source.

#### Scenario: An author adds a table without mentioning it
- **WHEN** the exporter tests run over the thesis sources
- **THEN** they fail and name the table or figure without a previous mention.

#### Scenario: A table has narrow columns
- **WHEN** the thesis is exported
- **THEN** no column is narrower than its longest word
- **AND** no table row is cut between two pages.

### Requirement: The thesis keeps apart the sources of the quoting delay

Chapter VI SHALL distinguish the active quoting time, which is short, from the time until the florists start quoting, which is long, and SHALL cite the source of each figure. A statement by a florist SHALL be attributed to her by role and date, and a statement of the author SHALL be attributed to him with its date and decision, never presented as words of a florist or as a measurement.

#### Scenario: A reviewer checks who said what about the delay
- **WHEN** a reviewer reads the explanation of why the shop takes long to answer
- **THEN** the estimate of 30 to 90 minutes and the reason that they postpone quoting are cited to a florist with the date 6 December 2026
- **AND** the statement that the task is short but weighs on them to start is attributed to the author, with D-052 and the date 11 December 2026, and supported only by the florists' own descriptions recorded in the process evidence.

#### Scenario: A reader looks for the effect of the system on the burden of quoting
- **WHEN** a reader looks for whether quoting with the app weighs less than with the spreadsheet
- **THEN** chapter VI describes the design choices aimed at that burden, each with its evidence, and states that the effect in real use is evaluated in the usability test of the training
- **AND** it carries a `[pendiente: …]` mark for the florists' opinion until it is recorded, without claiming the effect.

### Requirement: The acknowledgements thank the florists and the internal advisor

The front matter SHALL include acknowledgements written in the first person that name the two florists by first name only and thank the internal advisor, whose full name SHALL come from the private cover data at export and SHALL NOT be versioned.

#### Scenario: The thesis is exported without the private cover
- **WHEN** the exporter runs without the private cover file
- **THEN** the acknowledgements show the florists' first names and the neutral placeholder for the internal advisor
- **AND** no surname of the florists or the advisor appears in the repository.

