# Norwood.ma jobs — verified source inventory (2026-12-02)

Status: this inventory supports the Jobs page's direct employer links and Norwood-specific sector searches. It is not a separate import or publication pipeline. Only approved integrations in `data/job-feeds.json` produce the live listing cards. Other sources open employer career pages or external search results and are not represented as integrated listings.

The Jobs page now covers Moderna, FM, the Town's major private employers, all five hotels in Norwood, local healthcare providers, restaurants, retail, manufacturing/laboratory work, and warehouse/delivery work. The Town of Norwood's 2024 Economic Development annual report is the source for the major employer roster. Small independent employers are reached through Norwood-specific job searches because there is no complete shared public feed for every local business.

## Verified employer career pages and searches

| Employer/source | Public URL / endpoint | Integration status |
|---|---|---|
| Moderna | https://modernatx.wd1.myworkdayjobs.com/en-US/M_tx | Official career portal; search Norwood location; automated feed not verified |
| FM | https://careers.fm.com/careers-home/jobs | Official job search; automated feed not verified |
| Home Market Foods | https://job-boards.greenhouse.io/homemarketfoods | Public Greenhouse board; live feed integration remains in `data/job-feeds.json` |
| UPS | https://www.jobs-ups.com/ | Official career site; automated feed not verified |
| Instron | https://www.instron.com/en/our-company/careers/ | Official career page; automated feed not verified |
| M.S. Walker | https://www.mswalker.com/careers/ | Official career page; automated feed not verified |
| Metropolitan Cabinets & Countertops | https://metcabinet.com/about-us/careers/ | Official career page and ADP board linked; automated feed not verified |
| Central Auto Team / Nucar Honda Norwood | https://www.central.us/careers/ ; https://www.nucarhondanorwood.com/careers/ | Employer career pages; automated feed not verified |
| CertainTeed | https://www.certainteed.com/about-us/careers | Official career page; automated feed not verified |
| Ellis Rehabilitation & Nursing Center | https://www.theellis.com/employment | Official employment page |
| Nova Biomedical (includes former Advanced Instruments operation) | https://www.novabiomedical.com/company/careers/ | Official career page |
| GZA GeoEnvironmental | https://www.gza.com/careers | Official career page |
| Cramer | https://www.cramer.com/about/careers/ | Official career page |
| Atrius Health | https://careers.unitedhealthgroup.com/location/norwood-jobs/34088/6252001-6254926-4945952/4 | Official Norwood job results |
| Norwood HealthCare | https://norwood.employ.onshift.com/job_positions/submit_interest | Official employment interest page |
| Big Y Norwood | https://cta.cadienttalent.com/index.jsp?applicationName=BigYNonReqExt&deviceMode=desktop&locale=en_US&location_id=98438440999&seq=locationDetails | Official location hiring page; automated reuse/API permissions unverified |
| Walgreens Norwood | https://jobs.walgreens.com/en/location/norwood-jobs/1242/6252001-6254926-4945966/4 | Official Norwood job search |
| Norwood Public Schools | https://www.norwood.k12.ma.us/hr/job-openings ; https://employer.schoolspring.com/jobs/?employer=11784 | Official employment page and SchoolSpring listings |
| Town of Norwood | https://www.norwoodma.gov/departments/human_resources/current_employment_opportunities.php | Official municipal employment page |

## Five Norwood hotels

- Four Points by Sheraton Norwood
- Residence Inn Boston Norwood/Canton
- Courtyard Boston Norwood/Canton
- Hampton Inn Boston-Norwood
- Holiday Inn Express & Suites Norwood–Boston Area

The Jobs page links the three Marriott properties to Marriott's Massachusetts career search, Hampton to Hilton careers, and Holiday Inn Express to IHG careers, plus an Indeed search limited to Norwood. Franchise/operator hiring may appear under a management company name.

## Sector searches

- Hotels and hospitality: https://www.indeed.com/jobs?q=hotel&l=Norwood%2C+MA&radius=0
- Healthcare: https://www.indeed.com/jobs?q=healthcare&l=Norwood%2C+MA&radius=0
- Medical offices: https://www.indeed.com/jobs?q=medical+office&l=Norwood%2C+MA&radius=0
- Restaurants and food service: https://www.indeed.com/jobs?q=restaurant+OR+server+OR+cook&l=Norwood%2C+MA&radius=0
- Retail: https://www.indeed.com/jobs?q=retail&l=Norwood%2C+MA&radius=0
- Manufacturing and laboratory: https://www.indeed.com/jobs?q=manufacturing+OR+lab&l=Norwood%2C+MA&radius=0
- Warehouse and delivery: https://www.indeed.com/jobs?q=warehouse+OR+delivery&l=Norwood%2C+MA&radius=0

## Feed policy

- Only `data/job-feeds.json` contains enabled live integrations.
- Do not add guessed API slugs, scrape job sites manually, or use paid feeds.
- Include a job card only when the actual position worksite is verified within Norwood.
- Keep Norwood as the default location; direct employer portals and sector searches must make their location scope clear.
- Norwood Hospital is closed and must not be described as an active local hiring site.
- Do not turn external search results into Norwood.ma job cards without validating the worksite, current status, and permitted source.
