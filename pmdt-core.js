/* =====================================================================
   PMDT CORE  (pmdt-core.js)
   ---------------------------------------------------------------------
   This one file is loaded by BOTH pages:
     - survey.html  (participants)  -> individual report
     - index.html   (admins)        -> aggregated report + CSV
   Keeping the questions, weights and scoring in ONE place means the
   two reports can never disagree with each other.

   Source: 20261127_PMDT_Tool_DES_Streamlined_v1.xlsx
     - "Final tool_PMDT"        -> question text + 5 answer options
     - "Score Mapping_rubric"   -> option 1 = score 1 ... option 5 = score 5
     - "Weightage & scoring"    -> weight of each question (1 or 2)

   Scoring rule (same as the Excel sheet):
     score of a group = sum(score x weight) / sum(weight answered)
   It stays on the 1 to 5 scale.

   Everything lives inside one object called PMDT, so nothing clashes
   with the code in the pages.
===================================================================== */
var PMDT = (function () {

  /* ---------------------------------------------------------------
     1. FIXED LISTS
  --------------------------------------------------------------- */

  /* The 4 personnel management functions, in the order they are asked.
     "short" is used where space is tight (table headers, CSV columns). */
  var FUNCTIONS = [
    { name: 'Staffing',                 short: 'Staffing',    cls: 'fn-staffing'    },
    { name: 'Recruitment',              short: 'Recruitment', cls: 'fn-recruitment' },
    { name: 'Learning and Development', short: 'L&D',         cls: 'fn-ld'          },
    { name: 'Performance Management',   short: 'PMS',         cls: 'fn-pm'          }
  ];

  /* The 4 focus areas (columns of the function x focus area grid) */
  var FOCUS_AREAS = [
    'Resources, Roles and Capacity',
    'Systems and Processes',
    'Data and Technology',
    'Partnerships and Values'
  ];

  /* Maturity bands. A score belongs to the first band whose "upTo"
     it does not exceed. Upper limits are inclusive, so a score of
     exactly 2.00 (everyone picked option 2) reads as "Informal". */
  var MATURITY = [
    { upTo: 1, label: 'Non-existent', range: '1.00',        desc: 'No practices or systems are in place.' },
    { upTo: 2, label: 'Informal',     range: '1.01 – 2.00', desc: 'Ad hoc practices that are specific to the person, team, and/or situation. Inconsistent and dependent on individual initiative rather than organisation-wide systems.' },
    { upTo: 3, label: 'Enabled',      range: '2.01 – 3.00', desc: 'Policy processes, capability, and support systems are in place. Conditions are created for implementation, but usage may still vary across teams or functions.' },
    { upTo: 4, label: 'Practiced',    range: '3.01 – 4.00', desc: 'Formal systems and practices are enacted, generally effective but requiring concerted effort and management support to sustain and deepen adoption.' },
    { upTo: 5, label: 'Embedded',     range: '4.01 – 5.00', desc: 'Systems and practices are part of culture, used consistently and confidently, with success. Regular review drives continuous improvement.' }
  ];

  /* ---------------------------------------------------------------
     2. THE 50 QUESTIONS
     Each question looks like:
       { id: 1, fn: 'Staffing', fa: 'Resources, Roles and Capacity',
         theme: 'Priority staff adequacy', weight: 1,
         q: 'To what extent does DE&S ...?',
         options: [ '...score 1...', '...score 2...', ..., '...score 5...' ] }
     options[0] is worth 1 point, options[4] is worth 5 points.

     IMPORTANT: the question numbers per function (Staffing 1-13,
     Recruitment 14-21, L&D 22-35, PMS 36-50) are also written into
     supabase_setup.sql, which checks every submission. If you ever
     change the questions, update both files.
  --------------------------------------------------------------- */
  var QUESTIONS = [
    {"id": 1, "fn": "Staffing", "fa": "Resources, Roles and Capacity", "theme": "Priority staff adequacy", "weight": 1, "q": "To what extent does DE&S allocate adequate statistical, technical, administrative and supervisory staff across State DE&S, Range Offices, DPMUs and BSOs to meet priority statistical functions and organisational objectives?", "options": ["The department does not formally assess or allocate adequate staffing in its priority units or functions.", "The department allocates staff to priority units informally, guided by immediate needs rather than a structured assessment of staffing requirements.", "The department has initiated processes to assess staffing adequacy in key units, though allocation practices vary across departments.", "The department has enacted formal procedures to allocate sufficient staff to priority units, with periodic reviews to maintain its strategic objectives.", "The department has institutionalised systematic, data-informed staffing allocation that ensures optimal staff deployment across all strategic and key functions."]},
    {"id": 2, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Succession and critical post pipelines", "weight": 1, "q": "To what extent does DE&S plan for continuity in critical leadership and technical positions across State DE&S, Range Offices and DPMUs by tracking retirements, vacancies and career progression within the OS&ES and OSS&ES cadres?", "options": ["The department does not formally track retirement risks or undertake any succession planning for critical leadership positions.", "The department addresses leadership vacancies as they arise, focusing only on immediate replacements without a structured succession strategy.", "The department has initiated basic efforts to track retirement and attrition data, with preliminary identification of potential successors for key positions, though these practices are not yet applied consistently.", "The department has formalised and enacted structured succession planning processes that identify critical posts, prepare staff for higher responsibilities, and ensure leadership continuity.", "The department has embedded proactive, data-informed succession planning practices that maintain a leadership pipeline and support long-term organisational stability and continuity."]},
    {"id": 3, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Contract and Contingent Workforce Governance", "weight": 1, "q": "How effectively does DE&S govern the engagement of contractual, outsourced, project-based or other non-regular personnel used for statistical, technical, IT or survey-related functions, including clear role allocation and mechanisms for service continuity?", "options": ["The department does not have formal policies or oversight mechanisms to govern the engagement of contractual or contingent staff.", "The department engages contractual and deputed staff on an ad hoc basis, with limited transparency and coordination across functions.", "The department has initiated the development of guidelines for managing contractual and contingent staff, though implementation and oversight are not yet consistent.", "The department has formalised and enacted clear policies and transparent criteria for engaging contractual staff, ensuring accountability and service continuity.", "The department has embedded structured governance mechanisms for contractual and contingent workforce management, ensuring strategic deployment, equitable treatment, and sustained performance oversight."]},
    {"id": 4, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Vacancy & Staffing Efficiency", "weight": 1, "q": "To what extent does DE&S systematically track vacancies across OS&ES, OSS&ES and other sanctioned positions and define recruitment timelines to address shortages across State, Range, DPMU and field-level functions?", "options": ["The department does not formally track or manage vacancies through defined processes.", "The department addresses vacancies as they arise, focusing only on immediate staffing needs without a structured vacancy management system.", "The department has initiated efforts to track vacancies and establish recruitment timelines, though these processes are not yet applied consistently across all units.", "The department has formalised and enacted structured vacancy management processes that define recruitment timelines and monitor adherence to reduce delays.", "The department has embedded proactive, data-informed vacancy management practices that use automated tracking and analytics to ensure timely and efficient recruitment across all roles."]},
    {"id": 5, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Staffing autonomy and workforce stability", "weight": 1, "q": "To what extent does DE&S have the autonomy and institutional flexibility required to fill priority statistical and technical positions in a timely manner, given the role of external recruitment authorities and government approvals?", "options": ["The department does not have recruitment autonomy and depends entirely on external approvals, leading to delays in filling positions.", "The department has limited recruitment autonomy, applied inconsistently and with minimal effect on workforce stability.", "The department exercises partial recruitment autonomy, allowing moderate flexibility in filling key or priority positions.", "The department has functional recruitment autonomy within sanctioned limits, enabling timely staffing and improved workforce stability.", "The department has embedded decentralized recruitment autonomy, enabling agile decision-making and sustained workforce stability across roles and levels."]},
    {"id": 6, "fn": "Staffing", "fa": "Resources, Roles and Capacity", "theme": "Attrition-Responsive Workforce Planning", "weight": 1, "q": "To what extent does DE&S use retirement, promotion, transfer, resignation and other attrition patterns to anticipate vacancies and plan recruitment for statistical and technical cadres?", "options": ["The department does not formally monitor or plan for staff attrition.", "The department records attrition data on an ad-hoc basis but does not systematically analyse it to inform recruitment or workforce planning.", "The department has initiated efforts to track and analyse attrition trends to guide periodic workforce adjustments.", "The department has enacted attrition analysis into recruitment planning to maintain workforce adequacy and continuity.", "The department has embedded predictive attrition analysis to anticipate staffing needs and align recruitment strategies for long-term workforce stability."]},
    {"id": 7, "fn": "Staffing", "fa": "Resources, Roles and Capacity", "theme": "Budgeted Staffing Resources", "weight": 1, "q": "To what extent does DE&S align staffing requirements across its statistical establishments with available budgetary resources and programme requirements?", "options": ["The department does not align staffing requirements with available budgetary resources.", "The department allocates budget for staffing reactively, with limited linkage to sanctioned positions or projected needs.", "The department allocates budgetary resources for staffing in alignment with approved positions, though without systematic monitoring.", "The department has formalised financial allocations that are aligned with staffing plans and monitors utilization to maintain workforce stability.", "The department has embedded budget-staffing integration systems, ensuring efficient resource utilization and proactive alignment with workforce priorities"]},
    {"id": 8, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Norm-based and spatially responsive staffing and deployment", "weight": 2, "q": "To what extent does DE&S align staffing levels and deployment across State DE&S, Range Offices, DPMUs and BSOs with prescribed norms and with geographic, demographic and functional considerations?", "options": ["The department does not follow any defined norms for staffing and deployment and does not consider spatial or demographic factors in staff allocation.", "The department makes staffing decisions as they arise, relying on local discretion, and accounts for regional differences informally, without a structured reference to service delivery norms.", "The department has initiated efforts to apply service delivery norms and to consider geographic and demographic factors in staffing decisions, though implementation remains inconsistent across units and regions.", "The department has formalised and enacted structured staffing systems guided by service delivery norms and by spatial and functional parameters, to ensure equitable deployment across functions and regions.", "The department has embedded norm-based staffing mechanisms with periodic reviews, supported by geospatial and demographic analytics, to ensure equitable, evidence-based deployment and effective service coverage across all regions."]},
    {"id": 9, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Mobility-responsive staffing", "weight": 1, "q": "To what extent does DE&S consider transfers, promotions, rotations, retirements and staff mobility when planning deployment across the Directorate, Ranges, DPMUs and BSOs?", "options": ["The department does not consider staff mobility or transfers in its deployment planning.", "The department manages staff transfers as they arise, without systematically assessing their impact on workforce distribution or service delivery.", "The department has initiated steps to incorporate mobility data into deployment planning to reduce service disruptions.", "The department has formalised and enacted processes that integrate transfer and rotation patterns into workforce deployment to ensure continuity and balanced staffing.", "The department has embedded dynamic deployment systems that anticipate mobility patterns, optimise workforce allocation, and support organisational agility."]},
    {"id": 10, "fn": "Staffing", "fa": "Systems and Processes", "theme": "Staffing needs assessment and workload analysis", "weight": 1, "q": "To what extent does DE&S conduct structured workload and staffing-needs assessments across statistical functions, cadres and locations to determine where additional or redistributed staff are required?", "options": ["The department does not formally assess staffing needs or workload requirements.", "The department identifies staffing needs informally, based on supervisor inputs, without structured analysis or data support.", "The department has initiated needs assessments and workload reviews in select units to inform staffing distribution.", "The department has formalised and enacted systematic needs assessment and workload analysis processes to guide equitable staffing decisions.", "The department has embedded data-driven workload analytics that enable continuous workforce optimisation and informed planning."]},
    {"id": 11, "fn": "Staffing", "fa": "Partnerships and Values", "theme": "Equity and Compliance in Staffing", "weight": 1, "q": "To what extent are DE&S staffing, recruitment, promotion and deployment decisions systematically guided by reservation requirements, gender equity and equitable representation across cadres and locations?", "options": ["The department does not monitor compliance with reservation or equity requirements.", "The department ensures compliance with equity norms as they arise, without consistent monitoring or documentation.", "The department has initiated monitoring mechanisms for reservation and equity compliance, though implementation varies across cadres and levels.", "The department has formalised and enacted systematic processes to ensure adherence to reservation norms and promote gender equity in staffing.", "The department has embedded equitable staffing practices that institutionalise diversity, inclusion, and compliance across all workforce levels."]},
    {"id": 12, "fn": "Staffing", "fa": "Data and Technology", "theme": "Technology adoption and integration for staffing", "weight": 2, "q": "To what extent does DE&S use and integrate technology (for example HR/establishment databases, dashboards, geospatial platforms) in staffing workflows, including deployment, transfers and vacancy monitoring?", "options": ["The department does not use digital tools or technology platforms for staffing management and relies entirely on manual processes and records.", "The department uses basic digital tools such as spreadsheets or emails on an ad hoc basis for isolated staffing activities (e.g., posting orders or deployment records), but workflows are neither centralised nor streamlined.", "The department has initiated adoption of structured staffing tools such as HRIS or dashboards and has begun integrating them into key workflows such as deployment tracking and vacancy management, with partial automation.", "The department has formalised and enacted integrated digital platforms and consistent technology-enabled staffing workflows, enabling centralised tracking, automated reporting and standardised workforce monitoring, with improved coordination, timeliness and transparency.", "The department has embedded advanced, interoperable digital systems across all staffing workflows, supporting real-time data exchange, workforce analytics and evidence-based decision-making."]},
    {"id": 13, "fn": "Staffing", "fa": "Data and Technology", "theme": "Data collection and strategic use of data for staffing", "weight": 2, "q": "To what extent does DE&S collect, store and analyse staffing data and use the analysis to inform workforce planning, recruitment, deployment and workforce stability?", "options": ["The department does not systematically collect or store staffing data and does not analyse it or use it to inform workforce-related decisions.", "The department collects staffing data inconsistently, in fragmented or manually updated formats, and reviews it only occasionally for basic reporting or compliance.", "The department has initiated mechanisms for systematic data collection and basic analysis for selected functions and uses the analysis to identify workforce gaps and inform some planning decisions.", "The department has formalised and enacted centralised databases that consolidate staffing information and structured processes for analysing staffing trends, using the insights to improve recruitment, deployment and workforce stability.", "The department has embedded comprehensive data systems that enable predictive analytics, real-time reporting and scenario modelling, to proactively align workforce planning with organisational goals."]},
    {"id": 14, "fn": "Recruitment", "fa": "Resources, Roles and Capacity", "theme": "Recruitment roles, responsibilities and team resourcing", "weight": 2, "q": "How are recruitment/establishment roles and responsibilities defined and allocated within DE&S, and to what extent are dedicated human resources assigned to carry them out?", "options": ["The department does not have formally defined recruitment roles and responsibilities and has no dedicated staff for recruitment.", "The department manages recruitment on an ad hoc basis, with unclear role assignment; responsibilities are given to staff informally, without defined roles, training or dedicated time.", "The department has defined and allocated recruitment roles with clear responsibilities and coordination mechanisms and has designated specific staff, though they often balance recruitment with other duties and have limited specialised training.", "The department has formalised recruitment roles, integrated them with broader HR functions and ensures they are consistently followed, supported by a fully staffed team with specialised roles for recruitment planning and execution.", "The department has embedded recruitment roles and a fully staffed, specialised recruitment team within its strategic workforce planning, ensuring alignment with long-term organisational goals."]},
    {"id": 15, "fn": "Recruitment", "fa": "Resources, Roles and Capacity", "theme": "Recruitment Capacity Building", "weight": 1, "q": "How does DE&S build the capability of officials responsible for establishment and recruitment, including understanding recruitment rules, cadre requirements, reservation provisions and workforce planning?", "options": ["The department currently does not have a structured learning and development program for recruitment staff.", "The department has conducted ad-hoc or need-based training for recruitment staff.", "The department has implemented basic training programs for recruitment staff on foundational recruitment processes, including sourcing, selection, and adherence to recruitment guidelines.", "The department has formalised and enacted structured and periodic training on advanced recruitment topics (e.g., structured interviews, inclusive hiring), with dedicated resources and alignment with organisational goals.", "The department has embedded continuous recruiter capacity building into workforce planning, delivering specialised training (e.g., HR analytics, emerging technologies) in alignment with stratgeic recruitment needs."]},
    {"id": 16, "fn": "Recruitment", "fa": "Systems and Processes", "theme": "Workflow Documentation and Compliance for Recruitment", "weight": 1, "q": "How well does DE&S document and maintain recruitment records—including vacancies, requisitions, advertisements, selection stages, appointments and cadre-wise recruitment history?", "options": ["The department does not document any part of its recruitment processes.", "The department has informally documented selected recruitment processes, but records are incomplete, inconsistently maintained, and not aligned with official guidelines (e.g., MOP, reservation rules).", "The department has maintained documented workflows for key recruitment stages, ensuring compliance with Manual of Office Procedure and reservation policies.", "The department has formalised and enacted documentation for recruitment, regularly reviewing and updating them based on feedback and alignment with emerging norms and government practices.", "The department has embedded dynamic documentation systems for recruitment, with real-time updates, version control, and digital platforms that ensure secure, accessible, and policy-aligned record-keeping."]},
    {"id": 17, "fn": "Recruitment", "fa": "Data and Technology", "theme": "Technology adoption and integration for recruitment", "weight": 2, "q": "To what extent does DE&S use and integrate digital tools (for example applicant tracking, job portals, requisition tracking) to manage requisitions, applications and appointments in recruitment?", "options": ["The department does not use digital tools or technology platforms for recruitment and relies entirely on manual processes to manage applications and track candidate progress.", "The department uses basic digital tools such as email or shared folders on an ad hoc basis for parts of the recruitment process; workflows are neither centralised nor streamlined, and technology is not integrated.", "The department has initiated adoption of structured recruitment tools such as an applicant tracking system or job portal to track candidate progress and automate initial stages, with key workflows digitised and partly automated.", "The department has formalised and enacted digital platforms to manage end-to-end recruitment (centralised tracking, automated communication, digital documentation and standardised candidate evaluation), with consistent coordination across recruitment stages.", "The department has embedded advanced, integrated recruitment technologies across all stages, supporting real-time tracking, automation, data-driven hiring decisions and continuous optimisation of workflows."]},
    {"id": 18, "fn": "Recruitment", "fa": "Data and Technology", "theme": "Data collection and strategic use of data for recruitment", "weight": 2, "q": "To what extent does DE&S collect and manage recruitment data (for example vacancies, requisition status, time to fill, sources) and use the analysis to support its recruitment objectives?", "options": ["The department does not collect any recruitment data and does not analyse or use recruitment data to inform hiring decisions.", "The department has collected some basic recruitment data (such as applicant numbers or sources) in an ad hoc and unstructured manner, without analysing it or applying it to recruitment objectives.", "The department has established systems to collect and maintain key recruitment metrics (such as time-to-hire and cost-per-hire) using defined templates or tools and uses basic analysis to inform operational improvements, though collection is not yet fully consistent or centralised.", "The department has formalised data collection and management for comprehensive recruitment data in alignment with data governance standards and has enacted data analysis into recruitment planning and decision-making to align hiring with workforce needs.", "The department has embedded systems to collect, centrally manage, analyse and regularly review recruitment data in real time, continuously optimising hiring strategies in alignment with long-term workforce and organisational goals."]},
    {"id": 19, "fn": "Recruitment", "fa": "Resources, Roles and Capacity", "theme": "Recruitment budget and infrastructure", "weight": 2, "q": "To what extent does DE&S maintain a budget and dedicated physical and digital infrastructure to support recruitment activities, including interviews, tests and candidate communication?", "options": ["The department does not allocate any specific budget and does not provide any dedicated physical or digital infrastructure for recruitment activities.", "The department allocates a minimal recruitment budget on an ad hoc basis and uses shared or makeshift spaces and basic digital tools (e.g., laptops, projectors), without structured planning.", "The department has a planned recruitment budget supporting regular hiring activities and dedicated physical spaces and basic digital infrastructure (e.g., interview rooms, internet access), though with limited adaptability to shifting needs.", "The department has formalised and enacted a structured recruitment budget, in line with financial guidelines, that consistently finances regular recruitment activities, and maintains well-equipped physical and digital environments for structured recruitment.", "TThe department has embedded recruitment budgeting within workforce planning, with a flexible, regularly reviewed budget, and advanced physical and digital infrastructure integrated to support continuous, flexible and strategic recruitment."]},
    {"id": 20, "fn": "Recruitment", "fa": "Partnerships and Values", "theme": "Candidate Experience and Transparency for Recruitment", "weight": 1, "q": "To what extent does DE&S contribute to a transparent, predictable and fair candidate experience across recruitment processes under its control, including communication, documentation and appointment-related processes?", "options": ["The department does not have any system in place to ensure a fair and positive recruitment experience for candidates.", "The department has informal practices in place to ensure a fair recruitment experience, such as providing job descriptions and acknowledging applications, but these efforts lack consistency and structure.", "The department has established some processes to standardise the candidate experience, such as standard interview procedures and clear response timelines, reflecting basic principles of fairness and transparency.", "The department has formalised and enacted mechanisms to ensure a positive recruitment experience by standardising interactions (e.g., using set interview formats, providing basic feedback) and aligning with the its core values,.", "The department has embedded transparency and fairness into its recruitment process by offering a superior candidate experience with personalised engagement, proactive communication, and timely, constructive feedback, fully reflecting civil service values at every stage."]},
    {"id": 21, "fn": "Recruitment", "fa": "Partnerships and Values", "theme": "External collaboration and formal partnerships for recruitment", "weight": 2, "q": "To what extent does DE&S collaborate with external stakeholders (for example universities, statistical and academic institutions, recruiting authorities) for recruitment, and how far are these partnerships formalised?", "options": ["The department does not engage with any external stakeholders for recruitment and has no formalised partnerships.", "The department has occasional, informal engagements with external stakeholders for recruitment, with no formal agreements, structured processes or defined goals.", "The department has explored avenues such as career fairs, job events or regular meetings and has established partnerships with basic agreements and some structured processes, with an emerging strategic approach.", "The department has formalised engagements with external partners through formal agreements, clear objectives, structured events and joint recruitment planning to attract a diverse talent pool.", "The department has embedded external partnerships for recruitment into its strategy, with continuous, well-governed collaborations (such as co-hosting recruitment events or piloting new recruitment methods) and measurable outcomes."]},
    {"id": 22, "fn": "Learning and Development", "fa": "Resources, Roles and Capacity", "theme": "L&D team resourcing, roles and responsibilities", "weight": 2, "q": "How are L&D roles and responsibilities defined and allocated within DE&S (including its working link with RIPAE&S), and to what extent are dedicated human resources assigned to L&D?", "options": ["The department does not define or allocate L&D roles and responsibilities and has no staff responsible for supporting learning and development activities.", "The department engages general staff in L&D on an ad hoc basis, relying on informal arrangements with unclear role boundaries.", "The department has defined basic L&D roles and designated an L&D team with limited specialisation and expertise, with some clarity on allocation and efforts to reduce overlaps.", "The department has formalised L&D roles with clear responsibilities, aligned with workforce planning and talent management, and has a dedicated team consistently engaged in planning and coordinating capacity-building initiatives.", "The department has embedded L&D roles and a specialised L&D team within its organisational strategy, delivering high-quality training aligned with workforce planning and long-term HR priorities."]},
    {"id": 23, "fn": "Learning and Development", "fa": "Resources, Roles and Capacity", "theme": "L&D Staff Capacity", "weight": 1, "q": "How does DE&S/RIPAE&S build the capability of officials responsible for training and capacity building to design competency-based and role-specific learning interventions?", "options": ["The department does not provide learning and development opportunities for L&D staff.", "The department has provided L&D opportunities to L&D staff on an ad-hoc basis such as need-based exposure to learning opportunities.", "The department has provided foundational learning opportunities for L&D staff, including basic trainings, though structured learning pathways remain limited.", "The department has formalised L&D opportunities for L&D staff through formal training plans, recognised certifications, and regular capacity-building programs to strengthen technical, functional, and behavioural competencies.", "The department has embedded continuous L&D opportunities for L&D staff into its talent development strategy, with defined learning pathways."]},
    {"id": 24, "fn": "Learning and Development", "fa": "Systems and Processes", "theme": "L&D Cross-functional Collaboration", "weight": 1, "q": "How effectively does DE&S connect L&D planning with statistical, survey, data, IT, establishment and field functions to ensure training responds to actual capability requirements?", "options": ["The department does not collaborate or formally coordinate with other functions in delivering training.", "The department has informal collaboration with the Learning and Development unit and with other functions on ad-hoc training initiatives.", "The department has established mechanisms for collaboration with other functions to align learning and development programs with employee needs, career development pathways, and organisational priorities.", "The department has formalised cross-departmental collaboration, engaging senior leadership to ensure training initiatives support workforce planning, operational goals, and continuous improvement.", "The department has integrated its L&D team as a strategic partner to leadership, providing insights into skill gaps, workforce readiness, and training impact to inform decision-making and shape the organisation's talent strategy."]},
    {"id": 25, "fn": "Learning and Development", "fa": "Systems and Processes", "theme": "Learner-centric design and relevance of learning content", "weight": 2, "q": "How does DE&S ensure that training is designed around learners and that relevant, role-specific learning materials are available to its officials?", "options": ["The department does not have a structured approach to training design or learner engagement and does not provide structured learning materials to its employees.", "The department uses informal, inconsistent approaches to learner engagement and design, based on facilitator preference, and provides generic learning materials that are only occasionally updated, with limited alignment to roles.", "The department has incorporated structured learner engagement strategies, such as interactive content, and maintains updated learning materials that are periodically reviewed and aligned with departmental goals.", "The department has formalised learner-centric techniques such as simulations, gamification and scenario-based modules, and role-specific learning materials that are updated regularly and aligned with employee responsibilities and career paths.", "The department has embedded an adaptive, data-informed design process that personalises learner journeys and delivers curated, continuously updated content tailored to roles and career stages and aligned with strategic priorities."]},
    {"id": 26, "fn": "Learning and Development", "fa": "Systems and Processes", "theme": "L&D process maturity and standardisation of training design and delivery", "weight": 2, "q": "How structured and aligned are DE&S's L&D processes, and its training design and delivery, with competency-based capacity building for each role (for example Karmayogi Manchitra)?", "options": ["The department does not have structured L&D processes or formalised training programmes and delivers training primarily to meet compliance requirements.", "The department has informal, ad hoc L&D processes and training programmes, focused on foundational or compliance-based topics and applied inconsistently, with limited linkage to organisational priorities or competency frameworks.", "The department has established L&D processes and structured training programmes covering functional, behavioural and domain-specific competencies, with periodic updates, though not yet fully aligned with organisational priorities and competency-based frameworks.", "The department has formalised and integrated competency-based capacity building processes for each role (such as Karmayogi Manchitra), with role- and level-specific programmes that link competencies to training, career growth and workforce planning.", "The department has embedded a consistent competency-based L&D process within its workforce strategy, with institutionalised training design and delivery systems that leverage digital platforms to align learning with career trajectories and organisational goals."]},
    {"id": 27, "fn": "Learning and Development", "fa": "Systems and Processes", "theme": "Workflow Documentation and Compliance for L&D", "weight": 1, "q": "How well does DE&S maintain records of employee training, participation, competencies addressed, completion and training outcomes across cadres and locations?", "options": ["The department does not have a formal system for documenting L&D activities, relying on inconsistent and ad-hoc recording practices.", "The department has informal and ad-hoc documentation practices, with limited consistency in recording training activities and no centralised system for storage or updates.", "The department has established a centralised repository for training materials, policies, and outcomes, with periodic updates to ensure accessibility and usability.", "The department has formaised well-documented and regularly reviewed training materials, policies, and procedures, ensuring alignment with evolving organisational needs and practices.", "The department has embedded systems that enable real-time updates and organisation-wide access to training records, ensuring accuracy, relevance, and integration with broader knowledge management practices."]},
    {"id": 28, "fn": "Learning and Development", "fa": "Systems and Processes", "theme": "Strategic Alignment of L&D", "weight": 1, "q": "To what extent are DE&S's learning priorities aligned with its evolving mandate—including digital transformation, CAPI, data analytics, administrative-data integration, data quality and statistical modernisation?", "options": ["The department does not have an alignment between learning and development efforts and its strategic learning objectives.", "The department has informal learning and development activities that primarily respond to immediate or reactive training needs, with limited strategic focus.", "The department has established alignment between learning and development efforts and its strategic learning objectives.", "The department has formalised the alignment of L&D efforts with workforce planning and its strategic learning objectives.", "The department has embedded L&D efforts within its strategic and workforce planning systems to proactively drive learning agendas aligned with evolving organisational objectives."]},
    {"id": 29, "fn": "Learning and Development", "fa": "Data and Technology", "theme": "Technology adoption and integration for L&D", "weight": 2, "q": "To what extent does DE&S use and integrate digital tools (for example an LMS, video conferencing, content platforms) to plan, deliver and track learning?", "options": ["The department does not have digital tools or technologies for managing learning and relies on manual processes.", "The department has used basic digital tools such as email and shared drives on an ad hoc basis, with no structured or consistent approach to integration.", "The department has implemented digital tools and platforms (such as a Learning Management System, video conferencing and content-sharing platforms, including government-approved learning systems) to manage learning in a structured manner.", "The department has formalised the adoption and integration of digital platforms to plan and manage learning, track participation and monitor progress, including tools such as discussion forums, digital resource libraries and AI-based learning platforms.", "The department has embedded diverse, integrated technology tools into its L&D ecosystem, ensuring real-time updates, personalised learning pathways and data-driven insights aligned with organisational goals."]},
    {"id": 30, "fn": "Learning and Development", "fa": "Data and Technology", "theme": "Data collection and strategic use of data for L&D", "weight": 2, "q": "To what extent does DE&S collect and manage L&D data (attendance, assessments, feedback, post-training outcomes) and analyse it to improve learning priorities and training effectiveness?", "options": ["The department does not collect or manage L&D data in a structured manner and does not analyse it to drive decisions.", "The department has collected some basic L&D data such as training deliveries and learner feedback, with inconsistent collection and fragmented storage, and has done basic descriptive analysis on an ad hoc basis without strategic alignment.", "The department has enabled structured collection of key L&D metrics using defined frameworks and tools and produces standardised reports and dashboards (such as completion rates and feedback) to improve training content and delivery.", "The department has formalised a comprehensive data system for collecting, validating and centrally managing L&D data in line with data governance standards and uses advanced analytics to identify patterns aligned with the competency-based capacity building framework.", "The department has embedded integrated, real-time L&D data systems and advanced analytics to drive strategic priorities, such as personalised learning and assessment of training effectiveness."]},
    {"id": 31, "fn": "Learning and Development", "fa": "Resources, Roles and Capacity", "theme": "L&D budget and infrastructure", "weight": 2, "q": "To what extent does DE&S maintain a budget (including through RIPAE&S) and dedicated physical and digital spaces to support learning and development?", "options": ["The department does not allocate any specific budget and does not provide any dedicated physical or digital infrastructure for learning and development.", "The department has allocated a minimal L&D budget on an ad hoc basis and uses shared or makeshift spaces and basic digital infrastructure (e.g., laptops, projectors), without structured planning.", "The department maintains a planned L&D budget in line with government policies and guidelines (such as the National Training Policy) and has dedicated physical spaces and basic digital infrastructure, with limited flexibility to support emerging needs.", "The department has formalised an aadequate, structured L&D budget aligned with capacity-building goals and adaptable to changing requirements, and well-equipped physical and digital environments for structured, diverse learning formats (workshops, group and blended learning).", "The department has embedded a strategically aligned, regularly reviewed and flexible L&D budget and advanced physical and digital learning spaces (including smart classrooms and virtual platforms) for continuous, flexible and strategic delivery."]},
    {"id": 32, "fn": "Learning and Development", "fa": "Partnerships and Values", "theme": "Cultural Integration in L&D", "weight": 1, "q": "To what extent do DE&S/RIPAE&S learning programmes reinforce values relevant to official statistics, including accuracy, integrity, objectivity, accountability, confidentiality and public service?", "options": ["The department does not integrate organisational culture or values into its learning and development efforts.", "The department has informally referenced organisational values during selected training sessions.", "The department has established systems to support the inclusion of core values in some training programs, with examples and content beginning to reflect organisational culture.", "The department has formalised the integration of its organisational culture and values (such as integrity, service, and accountability) into training content and delivery methods.", "The department has embedded its organisational values into all L&D programs, reflecting its values across program design, facilitation, learning objectives, and assessments to strengthen culture as a strategic asset."]},
    {"id": 33, "fn": "Learning and Development", "fa": "Partnerships and Values", "theme": "Continuous Learning Culture", "weight": 1, "q": "How does DE&S encourage continuous technical and professional learning among statistical personnel beyond mandatory or programme-specific training?", "options": ["The department has no systems, initiatives, or structures in place to foster or promote continuous learning.", "The department has informal learning sessions but lacks consistent promotion or integration into its core functions.", "The department has promoted learning regularly, with some structure in place, though it’s not fully embedded as a core function.", "The department has formalised and enacted continuous learning with regular initiatives, and learning is seen as a key part of its development.", "The department has embedded continuous learning culture where employees at all levels are engaging in ongoing development, and their commitment to learning is being recognised and encouraged."]},
    {"id": 34, "fn": "Learning and Development", "fa": "Partnerships and Values", "theme": "Diversity, Equity, and Inclusion in learning and development", "weight": 1, "q": "To what extent are DE&S learning opportunities accessible equitably across State DE&S, Ranges, DPMUs and BSOs and across different cadres and roles?", "options": ["The department has not integrated inclusivity and accessibility principles into its learning and development processes.", "The department has occasionally and informally referenced inclusivity and accessibility principles in selected training sessions.", "The department has established systems to integrate inclusivity and accessibility principles into its training programs.", "The department has formalised practices to integrate inclusivity and accessibility principles in training programs.", "The department has mbedded inclusivity and accessibility principles in all learning and development in all its training pograms ensuring relevance for all employees."]},
    {"id": 35, "fn": "Learning and Development", "fa": "Partnerships and Values", "theme": "Strategic partnerships and external collaboration for L&D", "weight": 2, "q": "To what extent does DE&S develop external partnerships and collaborate with external institutions (universities, statistical and training institutions, development partners) to deliver its learning objectives?", "options": ["The department does not have any partnerships or collaborations with external partners for learning and development.", "The department has informal, ad hoc partnerships and collaborations, such as occasional workshops or events, without a structured approach or alignment with strategic learning objectives.", "The department has established basic formal partnerships and regular collaborations, participating in structured programmes and events, with clear objectives aligned to its strategic learning objectives.", "The department has formalised partnerships with external providers to support training and strategic learning objectives and co-creates tailored, high-quality programmes that address sector-specific needs and the emerging skills of officials.", "The department has embedded strategic, long-term, ecosystem-based partnerships across sectors, leveraging emerging technologies and shared resources to advance learning and organisational objectives."]},
    {"id": 36, "fn": "Performance Management", "fa": "Resources, Roles and Capacity", "theme": "PMS team resourcing, roles and responsibilities", "weight": 2, "q": "How are performance management roles and responsibilities (beyond APAR formalities) defined and allocated within DE&S, and are adequate human resources assigned to support them?", "options": ["The department has not defined or allocated performance management roles and responsibilities and has no dedicated staff for performance management.", "The department has limited staff informally assigned, on an ad hoc basis and mainly to compliance-driven activities such as APAR, with inconsistent, reactive and undocumented responsibilities; staffing is inaadequate to drive strategic alignment.", "The department has a dedicated performance management team with clearly delineated roles and accountability as per organisational guidelines, to carry out core activities such as goal-setting and evaluations.", "The department has formalised a fully staffed team with specialised roles, regular training and standardised processes integrated with broader HR systems, with roles explicitly linked to organisational objectives (such as goal cascading and structured evaluations).", "The department has embedded a dedicated team and performance management roles, fully integrated into workforce planning to align individual goals with organisational goals."]},
    {"id": 37, "fn": "Performance Management", "fa": "Resources, Roles and Capacity", "theme": "PMS Capacity Building", "weight": 1, "q": "How does DE&S build the capability of officials responsible for performance management, including goal-setting, feedback, appraisal and performance development?", "options": ["The department does not have learning and development interventions for performance management staff to address knowledge gaps in goal-setting, performance apprisals, feedbacks etc.", "The department has organised learning and development interventions on an ad-hoc basis, covering the APAR guidelines, performance measurement etc., however the content lacked standardisation and alignment with organisational priorities.", "The department has provided structured learning and development interventions, with a focus on foundational aspects such as goal-setting, regular feedback etc. on a somewhat consistent basis.", "The department has formalised learning and development interventions that systematically integrates specific aspects of competency-based performance management such as goal-cascading, performance measurement, data systems, feedback and learning alignment etc.", "The department has embedded learning and development interventions to equip performance management staffs towards to consistently apply understanding and skills towards fostering high performance culture."]},
    {"id": 38, "fn": "Performance Management", "fa": "Resources, Roles and Capacity", "theme": "Feedback & Coaching Training", "weight": 1, "q": "How does DE&S prepare reporting and supervisory officers to provide timely, constructive and development-oriented feedback to statistical and administrative personnel?", "options": ["The department does not have feedback mechanism as part of its performance management.", "The department has offered sporadic feedback training on an ad-hoc basis, with focus on good practices during annual performance appraisal reviews, however the follow-up support doesn't exist.", "The department has organised regular training, covering feedback delivery, coaching skills, engagement techniques etc. to strengthen performance management effectiveness.", "The department has formalised feedback conversation into performance management and enhanced with data-driven methods, AI-powered tools and customised development plans.", "The department has embedded feedback conversations and integrated advanced techniques (such as real-time feedback tools, behavioral analytics etc.) to drive continuous improvement and alignment with organisational priorities."]},
    {"id": 39, "fn": "Performance Management", "fa": "Systems and Processes", "theme": "Performance management process and goal alignment", "weight": 2, "q": "How structured and aligned is DE&S's performance management process, and how effectively are performance goals set in line with its strategy and priorities, beyond the APAR?", "options": ["The department does not have a formal performance management system in alignment with guidelines such as APAR and does not follow formal goal-setting processes.", "The department has some performance management processes that use APAR as a reactive reference and sets goals on an ad hoc basis that are primarily compliance-driven and lack strategic alignment.", "The department has standardised and leveraged technology-enabled systems (such as an HRMS) to streamline compliance with guidelines such as APAR and uses structured goal-setting frameworks to set clear, measurable goals.", "The department has formalised performance management processes that are strategically aligned through structured goal-setting, goal alignment between individual and departmental levels and regular reviews.", "The department has embedded performance management processes and dynamic goal-setting that align performance outcomes with organisational priorities and strategic objectives."]},
    {"id": 40, "fn": "Performance Management", "fa": "Systems and Processes", "theme": "Feedback Frequency & Quality", "weight": 1, "q": "To what extent do DE&S supervisors provide regular developmental feedback on technical work, data quality, timeliness, analytical outputs and other role-specific performance areas beyond the annual appraisal cycle?", "options": ["The department does not follow structured approach to performance feedback.", "The department has included the performance feedback conversations as part of Annual Performance Reviews, however the conversations are retrospective, compliance-focussed rather than developmental.", "The department has provided structured feedback at regular intervals with basic coaching elements.", "The department has formalised continuous feedback through systematic feedback and coaching frameworks, structured check-ins and Individual Development Plans.", "The department has embedded continuous feedback and aligned individual development plans with performance management objectives."]},
    {"id": 41, "fn": "Performance Management", "fa": "Systems and Processes", "theme": "Documentation & Record Management for Performance Management", "weight": 1, "q": "How well does DE&S maintain performance-related records and documentation beyond formal APAR records, including goals, feedback, development needs and follow-up actions?", "options": ["The department does not have formal documentation of performance management records.", "The department has basic performance documentation on an ad-hoc basis, however the records are stored in disparate systems or physical files.", "The department has consistently documented performance data in centralised system to ensure basic reporting and compliance with guidelines.", "The department has formalised documentation of performance management records and has systematically leveraged to inform talent management decisions.", "The department has embedded dynamic management of performance records and its linkage with strategic objectives."]},
    {"id": 42, "fn": "Performance Management", "fa": "Data and Technology", "theme": "Technology adoption and integration for performance management", "weight": 2, "q": "To what extent does DE&S use and integrate digital tools (for example an HRMS) to track performance goals, reviews and evaluations?", "options": ["The department does not utilise digital tools or systems for performance tracking, reviews or evaluations.", "The department has used basic digital tools (such as shared drives, spreadsheets or APAR data entry) to track goals and reviews, but utilisation is sporadic, fragmented, reactive and lacks standardisation.", "The department has established a centralised performance management system with automated workflows (such as goal-setting and deadline reminders) and leveraged system-level integration for core performance management tasks.", "The department has formalised an integrated digital platform (such as an HRMS) linking goal-setting, feedback mechanisms and performance evaluation, with structured workflows and analytics, toward data-driven decision-making.", "The department has embedded a fully integrated, advanced performance management platform (with features such as dynamic goal adjustment and automated insights) that aligns performance tracking with organisational goals and drives strategic decisions."]},
    {"id": 43, "fn": "Performance Management", "fa": "Data and Technology", "theme": "Data collection and strategic use of data for performance management", "weight": 2, "q": "To what extent does DE&S collect and manage performance data and analyse it to identify trends, make timely course corrections and align individual, team and organisational performance?", "options": ["The department does not collect or manage performance data and does not analyse it to support performance management objectives.", "The department has informally collected basic performance data such as review dates and ratings, with fragmented management, and has done basic descriptive analysis (completion rates, average ratings) on an ad hoc basis without strategic alignment.", "The department has enabled structured collection of key performance metrics such as goal completion rates and review ratings using defined frameworks and tools and produces standardised reports and dashboards to track performance trends.", "The department has formalised a comprehensive data system for systematic performance data capture in alignment with data governance standards and analyses the data to identify trends, inform timely course corrections and align individual, team and organisational goals.", "The department has embedded an integrated, real-time performance data system and data-driven decision-making that drives proactive adjustments and continuous optimisation of performance strategies."]},
    {"id": 44, "fn": "Performance Management", "fa": "Resources, Roles and Capacity", "theme": "Performance management budget and infrastructure", "weight": 2, "q": "To what extent does DE&S maintain a budget and dedicated physical and digital spaces (including confidential spaces for reviews) to support performance management?", "options": ["The department does not have a dedicated budget or any dedicated physical or digital infrastructure for performance management.", "The department has made reactive budget allocations for urgent needs (such as compliance tools or mandatory training), which are inconsistent or insufficient, and uses shared or makeshift spaces and basic digital infrastructure on an ad hoc basis.", "The department has a defined annual budget to support core performance management activities (such as manager training, standardised evaluation tools and regular reviews) and dedicated physical spaces and basic digital infrastructure for structured activities.", "The department has formalised strategic budgeting aligned with performance management objectives, including investment in analytics tools and development programmes, and well-equipped physical and digital environments for structured performance management activities.", "The department has embedded dynamic budgeting that integrates organisational strategy and data-driven investments, and advanced physical and digital spaces that support continuous, flexible and strategic performance management."]},
    {"id": 45, "fn": "Performance Management", "fa": "Resources, Roles and Capacity", "theme": "Performance Evaluation Frameworks", "weight": 1, "q": "To what extent does DE&S use structured performance frameworks that capture role-specific expectations for statistical, technical, administrative and field personnel in addition to formal APAR requirements?", "options": ["The department does not utilise structured performance evaluation frameworks.", "The department has utilised basic forms or templates (such as annual appraisal sheets) towards performance evaluation, however it lacks standardisation, objectivity or alignment with organisational goals.", "The department has leveraged standardised frameworks (such as goal-setting, feedback forms) to ensure consistent and fair performance evaluations.", "The department has formalised comprehensive performance evaluation frameworks that integrate goal-setting, feedback mechanisms, and development planning.", "The department has embedded performance evaluation frameworks and dynamically aligned with strategic objectives with focus on data-driven improvement."]},
    {"id": 46, "fn": "Performance Management", "fa": "Partnerships and Values", "theme": "Values Integration for PMS", "weight": 1, "q": "To what extent does DE&S incorporate professional values relevant to official statistics—accuracy, integrity, objectivity, accountability, confidentiality and public service—into performance expectations and reviews?", "options": ["The department does not align its performance management processes with its organisational values.", "The department has incorporated key values like accountability, transparency into performance evaluations, however the practices are varied and inconsistent.", "The department has adopted standardised frameworks that systematically integrates values into performance criteria through standardised evaluation frameworks.", "The department has formalised and integrated organisational values to drive all aspects of performance management (such as goal-setting, feedback, evaluation) with clear expectations and accountability mechanisms.", "The department has embedded and explicitly linked its organisational values into its performance management system and using these values to guide decision making across all stages of performance cycle."]},
    {"id": 47, "fn": "Performance Management", "fa": "Partnerships and Values", "theme": "Feedback Culture", "weight": 1, "q": "How does DE&S ensure that feedback to statistical and supervisory personnel is timely, technically relevant, constructive and aligned with expected standards of statistical and administrative performance?", "options": ["The department does not align performance feedback conversations with its culture and values.", "The department has introduced ad-hoc feedback on organisational values, however it lacks cultural integration and value-based expectations are inaadequately referenced.", "The department has regularly incorporated culture and values with feedback in structured conversations.", "The department has formalised feedback systems that explicitly measure and reinforce organisational values and cultural expectations.", "The department has embedded feedback as a continuous cultural practice in alignment with performance expectations from its staff."]},
    {"id": 48, "fn": "Performance Management", "fa": "Partnerships and Values", "theme": "Learning Integration", "weight": 1, "q": "To what extent does DE&S use performance discussions and identified performance gaps to determine individual or role-specific learning and development requirements?", "options": ["The department does not have any structured link between performance management and learning and development.", "The department has conducted basic learning and development sessions during annual reviews, but these are not systematically linked to performance insights.", "The department has utilised performance data to inform learning and development recommendations and targeted learning interventions.", "The department has formalised performance evaluations to shape personalised development plans.", "The department has embedded performance evaluations to prescribe/develop dynamic learning pathways."]},
    {"id": 49, "fn": "Performance Management", "fa": "Partnerships and Values", "theme": "Recognition Systems", "weight": 1, "q": "To what extent does DE&S recognise employees who demonstrate behaviours such as statistical integrity, accuracy, innovation, timely delivery, effective field coordination, data-quality improvement or adoption of new methods?", "options": ["The department does not implement any formal recognition or reward mechanisms for its staff.", "The department has occasionally acknowledged values-driven behaviors that reflect organisational values, however the practices are varied and inconsistent.", "The department has constituted a recognition and reward systems that is link edwith culture and values.", "The department has formalised recognition of values-driven behaviors across all levels through several interventions such as bonuses, promotions, public recogition of exemplar behavior etc.", "The department has embedded values-driven behaviors as intrinsic link to its organisational culture."]},
    {"id": 50, "fn": "Performance Management", "fa": "Partnerships and Values", "theme": "Strategic alignment and collaboration with external partners for performance management", "weight": 2, "q": "To what extent does DE&S engage and formalise partnerships with external partners (for example academic, statistical and development institutions) to design and deliver performance management activities?", "options": ["The department does not engage with external stakeholders and has no formalised partnerships for performance management.", "The department has occasional, informal engagements and ad hoc partnerships for performance management, with no formal agreements or structured processes.", "The department has explored avenues such as workshops and best-practice exchanges and has established partnerships with basic agreements and some structured processes (e.g., regular meetings or shared resources).", "The department has formalised engagements and partnerships with formal agreements and clear objectives, creating tailored programmes focused on leadership development, employee engagement and performance.", "The department has embedded external partnerships for performance management into its strategy, with continuous, well-governed, collaborative engagements (such as AI-driven performance analytics and immersive feedback training) and measurable outcomes."]}
  ];

  /* ---------------------------------------------------------------
     3. SMALL HELPERS
  --------------------------------------------------------------- */

  /* Make any text safe to put inside HTML (stops code injection) */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Keep only real function names, in the standard order */
  function orderFunctions(fns) {
    var wanted = fns && fns.length ? fns : FUNCTIONS.map(function (f) { return f.name; });
    return FUNCTIONS.map(function (f) { return f.name; })
                    .filter(function (n) { return wanted.indexOf(n) !== -1; });
  }

  /* All questions belonging to the given functions */
  function questionsFor(fns) {
    var list = orderFunctions(fns);
    return QUESTIONS.filter(function (q) { return list.indexOf(q.fn) !== -1; });
  }

  /* Look up the function settings (short name, colour class) by name */
  function fnInfo(name) {
    for (var i = 0; i < FUNCTIONS.length; i++) if (FUNCTIONS[i].name === name) return FUNCTIONS[i];
    return { name: name, short: name, cls: '' };
  }

  /* Maturity band for a score (null = no score) */
  function maturity(score) {
    if (score == null || isNaN(score)) return null;
    for (var i = 0; i < MATURITY.length; i++) {
      /* small tolerance so 2.0000001 from rounding still counts as 2 */
      if (score <= MATURITY[i].upTo + 1e-9) return MATURITY[i];
    }
    return MATURITY[MATURITY.length - 1];
  }

  /* Colour class for a score: red up to 1, yellow up to 3, green above.
     (Same thresholds as the earlier version of the tool.) */
  function colourClass(score) {
    if (score == null || isNaN(score)) return 'chip-empty';
    if (score <= 1) return 'chip-red';
    if (score <= 3) return 'chip-yellow';
    return 'chip-green';
  }

  /* Two decimals, or a dash when there is no score */
  function fmt(score) {
    return (score == null || isNaN(score)) ? '–' : score.toFixed(2);
  }

  /* ---------------------------------------------------------------
     4. SCORING
     answersList = ONE OR MORE answer objects, e.g.
        [ { "1": 3, "2": 5, ... },  { "1": 4, "2": 2, ... } ]
     - Individual report: pass a list with one person's answers.
     - Aggregated report: pass everyone's answers. All answers are
       pooled: sum(score x weight) over everyone / sum(weight) over
       everyone (the "pooled weighted" method).

     Returns:
       { byFunction: { 'Staffing': { score: 3.12, weight: 32 }, ... },
         byCell:     { 'Staffing': { 'Data and Technology': {score, weight}, ... }, ... } }
  --------------------------------------------------------------- */
  function computeScores(answersList, fns) {
    var list = orderFunctions(fns);
    var fnAcc = {}, cellAcc = {};

    /* start every total at zero */
    list.forEach(function (fn) {
      fnAcc[fn] = { sum: 0, weight: 0 };
      cellAcc[fn] = {};
      FOCUS_AREAS.forEach(function (fa) { cellAcc[fn][fa] = { sum: 0, weight: 0 }; });
    });

    /* add up score x weight for every answered question */
    (answersList || []).forEach(function (answers) {
      if (!answers) return;
      questionsFor(list).forEach(function (q) {
        var s = Number(answers[q.id]);              /* keys may be "1" or 1 */
        if (!(s >= 1 && s <= 5)) return;            /* not answered / invalid: leave out */
        fnAcc[q.fn].sum      += s * q.weight;
        fnAcc[q.fn].weight   += q.weight;
        cellAcc[q.fn][q.fa].sum    += s * q.weight;
        cellAcc[q.fn][q.fa].weight += q.weight;
      });
    });

    /* turn totals into scores */
    function toScore(acc) {
      return { score: acc.weight ? acc.sum / acc.weight : null, weight: acc.weight };
    }
    var byFunction = {}, byCell = {};
    list.forEach(function (fn) {
      byFunction[fn] = toScore(fnAcc[fn]);
      byCell[fn] = {};
      FOCUS_AREAS.forEach(function (fa) { byCell[fn][fa] = toScore(cellAcc[fn][fa]); });
    });
    return { byFunction: byFunction, byCell: byCell };
  }

  /* Does this function have any question in this focus area? */
  function hasQuestions(fn, fa) {
    return QUESTIONS.some(function (q) { return q.fn === fn && q.fa === fa; });
  }

  /* ---------------------------------------------------------------
     5. REPORT (HTML)
     Builds the one-page report. Used on screen and for the PDF.
     opts = {
       title:       'Self-Assessment Report',
       subtitle:    'Preliminary report',
       details:     [ ['Name', 'A. Kumar'], ['Position', '...'] ],
       disclaimer:  'text ...',
       functions:   ['Staffing', ...],
       scores:      result of computeScores(),
       extraAnnex:  optional HTML added to the annexure page
     }
     The first page holds the results. The annexure (page 2) explains
     the maturity levels (and, for participants, the privacy notice).
  --------------------------------------------------------------- */
  function reportHTML(opts) {
    var fns = orderFunctions(opts.functions);
    var s = opts.scores;
    var h = '';

    h += '<div class="rpt">';

    /* ---------- PAGE 1 ---------- */
    h += '<div class="rpt-page">';

    /* header with logo */
    h += '<div class="rpt-head">' +
           '<img src="cegis_logo.png" alt="CEGIS" onerror="this.style.display=\'none\'">' +
           '<div><div class="rpt-tool">Personnel Management Diagnostic Tool</div>' +
           '<div class="rpt-title">' + esc(opts.title) + '</div></div>' +
         '</div>';

    /* details box (respondent or instance) */
    h += '<div class="rpt-details">';
    (opts.details || []).forEach(function (d) {
      h += '<div class="rpt-detail"><span>' + esc(d[0]) + '</span><strong>' + esc(d[1]) + '</strong></div>';
    });
    h += '</div>';

    /* disclaimer */
    h += '<div class="rpt-disclaimer"><strong>' + esc(opts.subtitle || 'Preliminary report') + '</strong>' +
         esc(opts.disclaimer) + '</div>';

    /* function score tiles */
    h += '<div class="rpt-section-title">Function-wise maturity scores</div>';
    h += '<div class="rpt-tiles rpt-tiles-' + fns.length + '">';
    fns.forEach(function (fn) {
      var sc = s.byFunction[fn] ? s.byFunction[fn].score : null;
      var m = maturity(sc);
      h += '<div class="rpt-tile ' + fnInfo(fn).cls + '">' +
             '<div class="rpt-tile-name">' + esc(fn) + '</div>' +
             '<div class="rpt-tile-score ' + colourClass(sc) + '">' + fmt(sc) + '<small> / 5</small></div>' +
             '<div class="rpt-tile-label">' + (m ? esc(m.label) : 'No responses') + '</div>' +
           '</div>';
    });
    h += '</div>';

    /* function x focus area grid */
    h += '<div class="rpt-section-title">Scores by focus area</div>';
    h += '<table class="rpt-grid"><thead><tr><th>PM function</th>';
    FOCUS_AREAS.forEach(function (fa) { h += '<th>' + esc(fa) + '</th>'; });
    h += '</tr></thead><tbody>';
    fns.forEach(function (fn) {
      h += '<tr><td class="rpt-grid-fn">' + esc(fn) + '</td>';
      FOCUS_AREAS.forEach(function (fa) {
        var cell = s.byCell[fn] ? s.byCell[fn][fa] : null;
        var sc = cell ? cell.score : null;
        if (!hasQuestions(fn, fa) || sc == null) {
          h += '<td data-label="' + esc(fa) + '"><span class="rpt-chip chip-empty">–</span></td>';
        } else {
          var m = maturity(sc);
          h += '<td data-label="' + esc(fa) + '">' +
                 '<span class="rpt-chip ' + colourClass(sc) + '">' + fmt(sc) + '</span>' +
                 '<span class="rpt-chip-label">' + esc(m.label) + '</span>' +
               '</td>';
        }
      });
      h += '</tr>';
    });
    h += '</tbody></table>';

    /* legend + method note */
    h += '<div class="rpt-legend">' +
           '<span class="rpt-legend-title">Score key</span>' +
           '<span class="rpt-legend-item"><i class="chip-red"></i>1.00</span>' +
           '<span class="rpt-legend-item"><i class="chip-yellow"></i>1.01 – 3.00</span>' +
           '<span class="rpt-legend-item"><i class="chip-green"></i>3.01 – 5.00</span>' +
         '</div>';
    h += '<p class="rpt-note">Scores are weighted averages on a 1 to 5 scale: each answer is scored 1 to 5 and ' +
         'multiplied by its question weight (1 or 2, the number of themes the question covers). ' +
         'Maturity levels are explained in the annexure.' + (opts.methodNote ? ' ' + esc(opts.methodNote) : '') + '</p>';

    h += '</div>'; /* end page 1 */

    /* ---------- PAGE 2: ANNEXURE ---------- */
    h += '<div class="rpt-page rpt-annex">';
    h += '<div class="rpt-section-title">Annexure: Maturity framework</div>';
    h += '<table class="rpt-table"><thead><tr><th>Level</th><th>Description</th><th>Score range</th></tr></thead><tbody>';
    MATURITY.forEach(function (m, i) {
      h += '<tr><td><strong>Level ' + (i + 1) + ': ' + esc(m.label) + '</strong></td>' +
           '<td>' + esc(m.desc) + '</td><td class="rpt-nowrap">' + esc(m.range) + '</td></tr>';
    });
    h += '</tbody></table>';
    if (opts.extraAnnex) h += opts.extraAnnex;   /* already-built HTML (e.g. privacy notice) */
    h += '</div>';

    h += '</div>'; /* end .rpt */
    return h;
  }

  /* ---------------------------------------------------------------
     6. PDF DOWNLOAD
     Draws the report into a hidden, fixed-width (A4) box and saves it
     with html2pdf. Using a separate hidden box means the PDF looks the
     same on a phone as on a laptop.
     Needs html2pdf.bundle.min.js loaded on the page.
  --------------------------------------------------------------- */
  function downloadPdf(reportInnerHtml, filename, button) {
    var oldText = button ? button.textContent : '';
    if (button) { button.textContent = 'Generating…'; button.disabled = true; }

    /* hidden container as wide as the printable part of an A4 page */
    var box = document.createElement('div');
    box.className = 'rpt-print-host';
    box.innerHTML = reportInnerHtml;
    box.firstChild.classList.add('rpt-print');   /* turns off phone layout for the PDF */
    document.body.appendChild(box);

    function done() {
      if (box.parentNode) box.parentNode.removeChild(box);
      if (button) { button.textContent = oldText; button.disabled = false; }
    }

    var opt = {
      margin:      [10, 10, 10, 10],                    /* mm: top, left, bottom, right */
      filename:    filename,
      image:       { type: 'jpeg', quality: 0.97 },
      /* no windowWidth here: html2pdf centres the report in the real window, and
         a different width makes the picture shift sideways (cut-off edges) */
      html2canvas: { scale: 2, useCORS: true, logging: false, scrollX: 0, scrollY: 0 },
      jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' },
      /* start the annexure on a new page */
      pagebreak:   { mode: ['css'], before: '.rpt-annex', avoid: ['tr', '.rpt-tile', '.rpt-disclaimer'] }
    };

    /* tiny pause so the browser lays out the hidden box first */
    setTimeout(function () {
      html2pdf().set(opt).from(box.firstChild).save().then(done).catch(function (e) {
        done();
        alert('Could not create the PDF: ' + (e && e.message ? e.message : e));
      });
    }, 150);
  }

  /* ---------------------------------------------------------------
     7. CSV HELPERS
  --------------------------------------------------------------- */

  /* Put one value in CSV format: wrap in quotes, double any quotes inside.
     A leading = + - @ is neutralised so Excel cannot treat text as a formula. */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  /* rows = array of arrays -> CSV text (with a BOM so Excel reads UTF-8 correctly) */
  function toCsv(rows) {
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  /* Save text as a .csv file */
  function saveCsv(text, filename) {
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* Make a string safe for a file name */
  function safeFileName(s) {
    return String(s || 'PMDT').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').substring(0, 40) || 'PMDT';
  }

  /* ---------------------------------------------------------------
     What other files can use
  --------------------------------------------------------------- */
  return {
    FUNCTIONS: FUNCTIONS,
    FOCUS_AREAS: FOCUS_AREAS,
    MATURITY: MATURITY,
    QUESTIONS: QUESTIONS,
    esc: esc,
    orderFunctions: orderFunctions,
    questionsFor: questionsFor,
    fnInfo: fnInfo,
    maturity: maturity,
    colourClass: colourClass,
    fmt: fmt,
    computeScores: computeScores,
    reportHTML: reportHTML,
    downloadPdf: downloadPdf,
    toCsv: toCsv,
    saveCsv: saveCsv,
    safeFileName: safeFileName
  };
})();
