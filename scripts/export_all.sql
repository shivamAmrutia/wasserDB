--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgagent; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA pgagent;


ALTER SCHEMA pgagent OWNER TO postgres;

--
-- Name: SCHEMA pgagent; Type: COMMENT; Schema: -; Owner: postgres
--

COMMENT ON SCHEMA pgagent IS 'pgAgent system tables';


--
-- Name: pgagent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgagent WITH SCHEMA pgagent;


--
-- Name: EXTENSION pgagent; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgagent IS 'A PostgreSQL job scheduler';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.activity_logs (
    id integer NOT NULL,
    action text NOT NULL,
    entity_type text NOT NULL,
    entity_id integer NOT NULL,
    description text NOT NULL,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.activity_logs OWNER TO postgres;

--
-- Name: activity_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.activity_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.activity_logs_id_seq OWNER TO postgres;

--
-- Name: activity_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.activity_logs_id_seq OWNED BY public.activity_logs.id;


--
-- Name: admin_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.admin_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.admin_id_seq OWNER TO postgres;

--
-- Name: asset_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.asset_history (
    id integer NOT NULL,
    asset_id integer NOT NULL,
    staff_id integer NOT NULL,
    assigned_at timestamp without time zone NOT NULL,
    returned_at timestamp without time zone,
    notes text
);


ALTER TABLE public.asset_history OWNER TO postgres;

--
-- Name: asset_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.asset_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.asset_history_id_seq OWNER TO postgres;

--
-- Name: asset_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.asset_history_id_seq OWNED BY public.asset_history.id;


--
-- Name: assets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.assets (
    id integer NOT NULL,
    product_id integer NOT NULL,
    identification_number text NOT NULL,
    purchase_date timestamp without time zone NOT NULL,
    status text DEFAULT 'available'::text NOT NULL,
    location text NOT NULL,
    assigned_to_id integer,
    status_change_date timestamp without time zone NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.assets OWNER TO postgres;

--
-- Name: assets_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.assets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.assets_id_seq OWNER TO postgres;

--
-- Name: assets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.assets_id_seq OWNED BY public.assets.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    category text NOT NULL,
    brand text NOT NULL,
    model text NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.products_id_seq OWNER TO postgres;

--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.session (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


ALTER TABLE public.session OWNER TO postgres;

--
-- Name: staff; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.staff (
    id integer NOT NULL,
    netid text NOT NULL,
    name text NOT NULL,
    number text NOT NULL,
    date_of_joining timestamp without time zone NOT NULL,
    location text NOT NULL,
    office_number text NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.staff OWNER TO postgres;

--
-- Name: staff_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.staff_id_seq OWNER TO postgres;

--
-- Name: staff_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.staff_id_seq OWNED BY public.staff.id;


--
-- Name: activity_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs ALTER COLUMN id SET DEFAULT nextval('public.activity_logs_id_seq'::regclass);


--
-- Name: asset_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.asset_history ALTER COLUMN id SET DEFAULT nextval('public.asset_history_id_seq'::regclass);


--
-- Name: assets id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assets ALTER COLUMN id SET DEFAULT nextval('public.assets_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: staff id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff ALTER COLUMN id SET DEFAULT nextval('public.staff_id_seq'::regclass);


--
-- Data for Name: pga_jobagent; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_jobagent (jagpid, jaglogintime, jagstation) FROM stdin;
1007	2025-06-12 12:45:01.384476-04	my-macbook
\.


--
-- Data for Name: pga_jobclass; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_jobclass (jclid, jclname) FROM stdin;
\.


--
-- Data for Name: pga_job; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_job (jobid, jobjclid, jobname, jobdesc, jobhostagent, jobenabled, jobcreated, jobchanged, jobagentid, jobnextrun, joblastrun) FROM stdin;
\.


--
-- Data for Name: pga_schedule; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_schedule (jscid, jscjobid, jscname, jscdesc, jscenabled, jscstart, jscend, jscminutes, jschours, jscweekdays, jscmonthdays, jscmonths) FROM stdin;
\.


--
-- Data for Name: pga_exception; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_exception (jexid, jexscid, jexdate, jextime) FROM stdin;
\.


--
-- Data for Name: pga_joblog; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_joblog (jlgid, jlgjobid, jlgstatus, jlgstart, jlgduration) FROM stdin;
\.


--
-- Data for Name: pga_jobstep; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_jobstep (jstid, jstjobid, jstname, jstdesc, jstenabled, jstkind, jstcode, jstconnstr, jstdbname, jstonerror, jscnextrun) FROM stdin;
\.


--
-- Data for Name: pga_jobsteplog; Type: TABLE DATA; Schema: pgagent; Owner: postgres
--

COPY pgagent.pga_jobsteplog (jslid, jsljlgid, jsljstid, jslstatus, jslresult, jslstart, jslduration, jsloutput) FROM stdin;
\.


--
-- Data for Name: activity_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.activity_logs (id, action, entity_type, entity_id, description, "timestamp") FROM stdin;
1	CREATE	admin	1	Admin account created	2025-06-09 10:00:00
2	UPDATE	assets	2	Asset assigned to staff	2025-06-09 11:00:00
3	DELETE	products	3	Product marked as deleted	2025-06-09 12:00:00
4	CREATE	staff	4	New staff added	2025-06-09 13:00:00
5	UPDATE	assets	5	Asset status updated	2025-06-09 14:00:00
6	CREATE	products	6	New product added	2025-06-09 15:00:00
7	DELETE	staff	7	Staff marked as deleted	2025-06-09 16:00:00
8	UPDATE	assets	8	Asset location updated	2025-06-09 17:00:00
9	CREATE	admin	2	Admin account created	2025-06-09 18:00:00
10	UPDATE	products	9	Product details updated	2025-06-09 19:00:00
11	Created	asset	11	Created new asset: Gigabit 1122 Switcher (223212)	2025-06-09 17:20:53.135
12	Updated	asset	6	Updated asset: Logitech MX Master 4 (ID006)	2025-06-09 17:56:37.583
13	Updated	asset	11	Updated asset: Logitech C921 (223212)	2025-06-09 18:08:07.359
14	Created	asset	12	Created new asset: Joe Joe (1231231)	2025-06-09 18:35:11.082
15	Created	asset	13	Created new asset: Joe2 Joe2 (Joe2)	2025-06-09 18:35:59.353
16	Created	asset	15	Created new asset: Dell XPS 14 (ID011)	2025-06-13 14:32:31.589
17	Created	asset	16	Created new asset: Dell XPS 14 (asfasdfa)	2025-06-18 18:53:56.032
\.


--
-- Data for Name: asset_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.asset_history (id, asset_id, staff_id, assigned_at, returned_at, notes) FROM stdin;
1	2	2	2023-02-20 00:00:00	\N	Assigned to Jane Smith
2	4	4	2023-04-05 00:00:00	\N	Assigned to Bob Brown
3	6	6	2023-06-15 00:00:00	\N	Assigned to Diana Evans
4	8	8	2023-08-25 00:00:00	\N	Assigned to Fiona Green
5	10	10	2023-10-10 00:00:00	\N	Assigned to Hannah King
6	2	2	2023-02-20 00:00:00	2023-03-01 00:00:00	Returned by Jane Smith
7	4	4	2023-04-05 00:00:00	2023-05-01 00:00:00	Returned by Bob Brown
8	6	6	2023-06-15 00:00:00	2023-07-01 00:00:00	Returned by Diana Evans
9	8	8	2023-08-25 00:00:00	2023-09-01 00:00:00	Returned by Fiona Green
10	10	10	2023-10-10 00:00:00	2023-11-01 00:00:00	Returned by Hannah King
\.


--
-- Data for Name: assets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.assets (id, product_id, identification_number, purchase_date, status, location, assigned_to_id, status_change_date, is_deleted) FROM stdin;
1	1	ID001	2023-01-01 00:00:00	Available	New York	1	2023-01-15 00:00:00	f
2	2	ID002	2023-02-01 00:00:00	Assigned	Los Angeles	2	2023-02-20 00:00:00	f
3	3	ID003	2023-03-01 00:00:00	Available	Chicago	3	2023-03-10 00:00:00	f
4	4	ID004	2023-04-01 00:00:00	Assigned	Houston	4	2023-04-05 00:00:00	f
5	5	ID005	2023-05-01 00:00:00	Available	Phoenix	5	2023-05-01 00:00:00	f
7	7	ID007	2023-07-01 00:00:00	Available	San Antonio	7	2023-07-20 00:00:00	f
8	8	ID008	2023-08-01 00:00:00	Assigned	San Diego	8	2023-08-25 00:00:00	f
9	9	ID009	2023-09-01 00:00:00	Available	Dallas	9	2023-09-30 00:00:00	f
10	10	ID010	2023-10-01 00:00:00	Assigned	San Jose	10	2023-10-10 00:00:00	f
6	6	ID006	2023-05-31 04:00:00	available	MANHATTAN	6	2025-06-09 04:00:00	f
11	10	223212	2025-06-09 04:00:00	checkedout	MANHATTAN	8	2025-06-09 04:00:00	f
12	12	1231231	2025-06-09 04:00:00	available	MANHATTAN	\N	2025-06-09 04:00:00	f
13	13	Joe2	2025-06-09 04:00:00	available	MANHATTAN	\N	2025-06-09 04:00:00	f
15	1	ID011	2025-06-13 04:00:00	available	MANHATTAN	\N	2025-06-13 04:00:00	f
16	1	asfasdfa	2025-06-18 04:00:00	checkedout	MANHATTAN	6	2025-06-18 04:00:00	f
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (id, name, description, category, brand, model, is_deleted) FROM stdin;
1	Laptop	High-performance laptop	Electronics	Dell	XPS 14	f
3	Tablet	Portable tablet	Electronics	Samsung	Galaxy Tab S9	f
5	Keyboard	Mechanical keyboard	Accessories	Logitech	MX Keys	f
6	Mouse	Wireless mouse	Accessories	Logitech	MX Master 4	f
7	Printer	Color printer	Office	HP	LaserJet Pro	f
8	Router	Wi-Fi 7 router	Networking	Netgear	Nighthawk AX12	f
9	External HDD	2TB external hard drive	Storage	Seagate	Backup Plus	t
11	LAN connector	Connects several physical LAN connection together	Network Switch	Gigabit	1122 Switcher	f
12	Joe	Joe	Joe	Joe	Joe	f
13	Joe2	Joe2	Joe2	Joe2	Joe2	f
2	Smartphone	Latest smartphone	Accessories	Apple	iPhone 15	f
4	Monitor	5K monitor	Networking	LG	UltraFine	f
10	Webcam	HD webcam	Accessories	Logitech	C921	t
14	N/A	N/A	N/A	N/A	N/A	t
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.session (sid, sess, expire) FROM stdin;
GqPZHCh7Zh6_j4_lJ7sdhoY7my28SI5L	{"cookie":{"originalMaxAge":86400000,"expires":"2025-06-19T18:23:43.782Z","secure":false,"httpOnly":true,"path":"/"},"passport":{"user":1}}	2025-06-19 15:17:20
\.


--
-- Data for Name: staff; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.staff (id, netid, name, number, date_of_joining, location, office_number, is_deleted) FROM stdin;
1	net002	John Doe	1234567890	2023-01-15 00:00:00	New York	101	f
2	net003	Jane Smith	9876543210	2023-02-20 00:00:00	Los Angeles	102	f
3	net004	Alice Johnson	4567891230	2023-03-10 00:00:00	Chicago	103	f
4	net005	Bob Brown	7891234560	2023-04-05 00:00:00	Houston	104	f
5	net006	Charlie Davis	3216549870	2023-05-01 00:00:00	Phoenix	105	f
6	net007	Diana Evans	6549873210	2023-06-15 00:00:00	Philadelphia	106	f
7	net008	Ethan Harris	1472583690	2023-07-20 00:00:00	San Antonio	107	f
8	net009	Fiona Green	9638527410	2023-08-25 00:00:00	San Diego	108	f
9	net010	George Hill	8527419630	2023-09-30 00:00:00	Dallas	109	f
10	net011	Hannah King	7419638520	2023-10-10 00:00:00	San Jose	110	f
\.


--
-- Name: activity_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.activity_logs_id_seq', 17, true);


--
-- Name: admin_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.admin_id_seq', 1, false);


--
-- Name: asset_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.asset_history_id_seq', 10, true);


--
-- Name: assets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.assets_id_seq', 16, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.products_id_seq', 14, true);


--
-- Name: staff_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.staff_id_seq', 10, true);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: asset_history asset_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_pkey PRIMARY KEY (id);


--
-- Name: assets assets_identification_number_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_identification_number_unique UNIQUE (identification_number);


--
-- Name: assets assets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: staff staff_netid_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_netid_unique UNIQUE (netid);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_session_expire" ON public.session USING btree (expire);


--
-- Name: asset_history asset_history_asset_id_assets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_asset_id_assets_id_fk FOREIGN KEY (asset_id) REFERENCES public.assets(id);


--
-- Name: asset_history asset_history_staff_id_staff_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_staff_id_staff_id_fk FOREIGN KEY (staff_id) REFERENCES public.staff(id);


--
-- Name: assets assets_assigned_to_id_staff_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_assigned_to_id_staff_id_fk FOREIGN KEY (assigned_to_id) REFERENCES public.staff(id);


--
-- Name: assets assets_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- PostgreSQL database dump complete
--

