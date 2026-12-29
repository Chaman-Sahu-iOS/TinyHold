# Tinyhold: research behind the age stages

Dec 27, 2026

Five findings shape the product: keep screens away from the baby, use real parent voices, put movement risks first, treat AI as a helper that misses things, and keep AI companions out of the first two years.

## What the evidence says and what we do

| Finding | Product decision |
| --- | --- |
| The Indian Academy of Pediatrics says children under 2 [should not be exposed to any type of screen](https://www.indianpediatrics.net/mar2022/235.pdf). Occasional video calls with close family far away are the exception. | The baby device plays sound with a dark screen. No cartoons in any of the five stages. |
| The same guideline says not to use screens to feed or to calm a crying child. | Auto-soothe is sound only. |
| WHO advises [no screen time under 1 and none at age 1](https://www.ncbi.nlm.nih.gov/books/NBK541173/), and reading and storytelling with a caregiver instead. | Stories and songs by voice, and play cards that a parent does with the baby. |
| Common Sense Media advises [no AI toy companions at age 5 and under](https://about.commonsensemedia.org/press-room/press-releases/common-sense-media-warns-against-ai-toy-companions-after-research-reveals-safety-risks). In its tests, 27% of outputs were inappropriate for children. | No open AI conversation with the baby. AI face is moved out of the first two years. |
| In a study using recordings, singing [delayed distress much longer than speech](https://www.researchgate.net/publication/282271068_Singing_Delays_the_Onset_of_Infant_Distress), even in an unfamiliar language. | Lori in a parent’s own voice is the first soothing choice. |
| Hospital nurseries limit noise to [50 dBA averaged over an hour](https://clinician.nejm.org/sleep-machines-damage-infant-hearing-nejm-jw.NA34176). Sleep machines averaged 79 dBA at 30 cm. | Volume limit set at the cot during setup, automatic stop, device across the room. |
| Babies cry and fuss about [2 hours a day in the first 6 weeks](https://pubmed.ncbi.nlm.nih.gov/28385295/), falling to about 68 minutes by 10–12 weeks. Families differ widely. | Many cries are normal at 0–3 months. Alerts say “crying for 4 minutes”, not “something is wrong”. |
| CDC advises a parent who is getting upset to [put the baby in a safe place and step away](https://www.cdc.gov/autism/media/pdfs/milestone-moments-booklet21_eng_sng_fnl-508.pdf), checking every 5 to 10 minutes. | “I need a minute” button: calm timer, live view, and a call to the other parent. |
| Swaddling should stop [as soon as a baby shows signs of rolling](https://www.healthychildren.org/English/ages-stages/baby/diapers-clothing/pages/swaddling-is-it-safe.aspx); some start at 2 months. | “Tries to roll” button works from birth and shows the swaddling reminder. |
| Among 1,439 babies seen in one emergency department after bed falls, the [median age was 7 months](https://www.sciencedirect.com/science/article/abs/pii/S0020138320308159). | Bed-edge alert is a top feature from 3 months. |
| In a California study, hot liquids led injuries at [12–17 months](https://www.researchgate.net/publication/10732888_Rates_of_Pediatric_Injuries_by_3-Month_Intervals_for_Children_0_to_3_Years_of_Age), and swallowed medicines from 18 months. | Kitchen zone and a monthly home check at 1–2 years. |
| Seven children had died in [baby monitor cords](https://www.cpsc.gov/s3fs-public/5066.pdf) in the US since 2002, by the time of this warning. | Setup will not finish until the parent confirms at least 3 feet (1 metre) from the cot. |
| Most babies look when called by name [by 9 months](https://www.cdc.gov/autism/media/pdfs/milestone-moments-booklet21_eng_sng_fnl-508.pdf), and follow a one-step request without gestures by 18 months. | “Call baby back” starts at 9 months and always alerts the parent first. |

## How far AI can be trusted

| Task | Evidence | What it means |
| --- | --- | --- |
| Recognising crying at home | The best model in one study was right in [67% of its detections and found 55% of crying](https://arxiv.org/abs/2005.07036) | Loudness stays as the base alert; AI only adds the label |
| Lab model used at home | Score fell [from 0.66 to 0.24](https://pmc.ncbi.nlm.nih.gov/articles/PMC9609294/) (1 is perfect) | Test with real home sound, not clean clips |
| Body position | Models built on adults [do not work well on babies](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12567173); models tuned on babies do much better | Tune a model for babies before promising roll alerts |
| Under a blanket or in the dark | Researchers call this [challenging](https://arxiv.org/abs/2210.00662) because of covering and low light | Bare cot, dim night light, and “please check” wording |

## Play and sleep by age

| Stage | Play a parent does, prompted by the app | Sleep in 24 hours, naps included |
| --- | --- | --- |
| 0–3 months | Face to face talking, slow toy to follow, short tummy time | 14–17 hours |
| 3–6 months | Copy each other’s sounds, reach for a toy, tummy time | 12–16 hours from 4 months |
| 6–9 months | Peekaboo, bang and drop safe household things | 12–16 hours |
| 9–12 months | Find the hidden toy, wave bye-bye, name things | 12–16 hours |
| 1–2 years | Stack and fill, action songs, “show me your nose”, pretend play | 11–14 hours |

Play ideas follow the [WHO and UNICEF care cards](https://www.unicef.org/media/91181/file/4-CCD-Counselling-Cards.pdf) and CDC tips. Sleep ranges and the 30 minutes a day of tummy time for babies who don’t move around yet come from [WHO](https://www.ncbi.nlm.nih.gov/books/NBK541173/).

## Other products

| Product | Known for, according to 2026 reviews | What we take from it |
| --- | --- | --- |
| [CuboAi](https://www.babyenjoy.us/smart-baby-monitors/) | Covered face, rollover, cry and cough alerts | Parents expect these; ours must be honest about misses |
| [Nanit](https://www.babyenjoy.us/smart-baby-monitors/) | Sleep tracking from above the cot | Overhead view gives the clearest picture |
| [Owlet](https://www.babyenjoy.us/smart-baby-monitors/) | Pulse and oxygen from a sock | We stay out of health readings |

Our difference would be stages that change with the baby, a parent’s own lori in the family’s language, and a spare phone in place of a special camera. We have not tested whether these products already do the same.

## Limits of this research

- Most studies are from the US and other high-income countries. Homes where babies sleep beside parents on a floor bed are less studied, so test the zones there too.
- We found no study showing that a cloned parent voice helps or harms babies. Treat it as unproven.
- A paediatrician should review the stage rules before any family outside yours uses the app.
