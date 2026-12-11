## MODIFIED Requirements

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

### Requirement: The thesis summary states what was built and what is still to be measured

The thesis SHALL include a 200–250 word summary with objective, method, built scope, verified results, conclusion and keywords. It SHALL describe the project, not list pending tasks or internal identifiers. It SHALL state that the quoting time was not compared because the timing was cancelled, and SHALL NOT claim any reduction of time, autonomy, forgotten orders or impact.

#### Scenario: A reader looks for the measured impact in the summary
- **WHEN** a reader looks in the summary for the reduction of quoting time, autonomy, forgotten orders or impact
- **THEN** the summary says that the hypothesis was not contrasted and that the effect of the system remains to be measured
- **AND** it states only technical results backed by evidence, without test counts, evidence keys or issue numbers.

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

### Requirement: The methodology separates what was done from what is scheduled

Chapter IV SHALL present the session with the florists, the pilot and the training as scheduled activities until they happen, SHALL present a cancelled activity as cancelled with its decision, and SHALL NOT state real hours or measured results that are not recorded in the evidence.

#### Scenario: A reader looks for the results of the session with the florists
- **WHEN** a reader searches chapter IV for the times measured with the florists or for the real hours of the residency
- **THEN** the chapter states that the timing was cancelled on 11 December 2026 (D-052) and that what was obtained belongs to chapter VI
- **AND** it describes the private hours log without giving invented figures.

### Requirement: Chapter IV separates completed activities from programmed activities

The thesis SHALL distinguish completed activities, programmed activities and cancelled activities using the update log, the decisions and archived changes.

#### Scenario: A reader looks for the session with MACA in chapter IV
- **WHEN** a session, pilot, training or MACA measurement lacks execution evidence
- **THEN** chapter IV keeps it labeled as programmed or pending, or as cancelled with the decision that cancelled it
- **AND** completed activities cite their archived changes.

## ADDED Requirements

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
