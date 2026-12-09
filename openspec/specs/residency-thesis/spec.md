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

The versioned thesis SHALL NOT contain names of MACA's people, customer data, prices, recipes or account identifiers. It SHALL refer to people by role. Real names SHALL be inserted only into the delivered document, from a private file outside version control.

#### Scenario: A chapter mentions the business owners
- **WHEN** the text refers to the owner or the partner of the business
- **THEN** it uses their role and not their name.

#### Scenario: A chapter cites MACA's own material
- **WHEN** the text relies on MACA's audios, videos, spreadsheet or interviews
- **THEN** it cites them as personal communication or through the sanitized repository evidence
- **AND** quotes no price, recipe quantity or customer detail.

### Requirement: Problems, objectives and hypotheses trace to project evidence

Chapter I SHALL prioritize the problems with an explicit criterion traced to the process evidence. It SHALL state measurable specific objectives, and hypotheses that name their variables and indicators.

#### Scenario: A problem is listed
- **WHEN** a problem appears in the prioritized table
- **THEN** it shows its frequency, impact, priority and supporting evidence.

#### Scenario: A hypothesis is evaluated at the end of the project
- **WHEN** the results chapter evaluates the hypotheses
- **THEN** exactly one of the research, null and alternative hypotheses holds under the decision rule defined in chapter I
- **AND** the rule uses the measurements and the protocol named in chapter I.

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

Repository documents SHALL NOT state that the registered project title is kept with the multiplatform scope until the internal advisor confirms it. They SHALL state that it is pending that confirmation.

#### Scenario: A reader looks for the title status
- **WHEN** a reader checks the decisions, the guides, the thesis plan or chapter I
- **THEN** each one says that keeping the registered title is pending the internal advisor's confirmation
- **AND** none says that it is already confirmed.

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

Chapter IV SHALL present the session with the florists, the pilot and the training as scheduled activities until they happen, and SHALL NOT state real hours or measured results that are not recorded in the evidence.

#### Scenario: A reader looks for the results of the session with the florists
- **WHEN** a reader searches chapter IV for the times measured with the florists or for the real hours of the residency
- **THEN** the chapter states that the session is scheduled and that its results belong to chapter VI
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

The thesis SHALL include a 200–250 word summary with objective, method, built scope, verified results, conclusion and keywords. Any statement about time, autonomy, forgotten orders or impact SHALL be marked as `[PENDIENTE: medición con MACA]` until it is measured.

#### Scenario: A reader looks for the measured impact in the summary
- **WHEN** a reader looks in the summary for the reduction of quoting time, autonomy, forgotten orders or impact
- **THEN** the summary marks those results as `[PENDIENTE: medición con MACA]`
- **AND** it states only technical results backed by evidence.

### Requirement: The conclusions answer each specific objective with its evidence

The thesis SHALL include conclusions for each specific objective of chapter I, recommendations and professional experience, linked from the thesis README. Each conclusion SHALL reproduce its objective and cite an evidence file, archived change or pull request, and SHALL NOT claim unmeasured impact.

#### Scenario: A reviewer traces a conclusion to its objective
- **WHEN** a reviewer reads the conclusion of a specific objective
- **THEN** the conclusion opens with the objective as written in section 1.3.2
- **AND** it cites the evidence that supports each claim and names what remains pending.

### Requirement: Chapter IV separates completed activities from programmed activities

The thesis SHALL distinguish completed activities from programmed activities using the update log and archived changes.

#### Scenario: A reader looks for the session with MACA in chapter IV
- **WHEN** a session, pilot, training or MACA measurement lacks execution evidence
- **THEN** chapter IV keeps it labeled as programmed or pending
- **AND** completed activities cite their archived changes.

### Requirement: The hypothesis measures the active quoting time in every chapter

Chapter I SHALL define the dependent variable as the active quoting time: with the spreadsheet or the app already open, from the moment the florist finishes reading the request until she obtains the final price in the first four cases, or until the client message is ready to share in the fifth. Chapter I SHALL describe the current protocol of #23: each florist times five cases with each method in two rounds recorded in a form, and the median of each method uses the complete pairs. Chapters I and IV SHALL name the same endpoints. The time from receiving the message to sending the price SHALL be reported only as a self-reported complementary indicator, outside the hypothesis.

#### Scenario: A reviewer compares the measurement in chapters I and IV
- **WHEN** a reviewer reads the measurement in section 1.4 and in section 4.7.3
- **THEN** both start the timer when the request has been read and stop it at the final price
- **AND** both stop the fifth case when the client message is ready.

#### Scenario: A reviewer checks the sample size in chapter I
- **WHEN** a reviewer reads the decision rule and the measurement in section 1.4
- **THEN** both describe up to ten cases per method, five per florist, in two rounds recorded in a form
- **AND** neither describes the in-person measurement session that the protocol replaced on 4 December 2026.

#### Scenario: A reader looks for how long the shop takes to answer
- **WHEN** a reader looks for the response time from the received message to the sent price
- **THEN** chapter I lists it among the complementary indicators as an estimate by the florists before and after the pilot
- **AND** it attributes the prior estimate to a florist by role, without names or contact data.

