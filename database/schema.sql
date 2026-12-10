--
-- PostgreSQL database dump
--

\restrict 5YDdmyCBEutCk11ztsMlM8aDFE6TDFV12zsHOxxbvmQDfxYy7yDUyhvwSrTUwe2

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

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
-- Name: get_discounted_deals(text); Type: FUNCTION; Schema: public; Owner: postgres
--


CREATE FUNCTION public.get_discounted_deals(selected_location text)
RETURNS TABLE(
    product_name text,
    supermarket text,
    location text,
    original_price numeric,
    quantity integer,
    days_until_expiry integer,
    discount_percent numeric,
    discounted_price numeric
)
LANGUAGE sql
AS $$
    SELECT
        p.name,
        b.supermarket,
        b.location,
        sl.price,
        ib.quantity,
        ib.days_until_expiry,
        ib.discount_percent,
        ROUND(
            sl.price * (1 - ib.discount_percent / 100),
            2
        )
    FROM inventory_batches ib
    JOIN store_listings sl ON ib.listing_id = sl.id
    JOIN products p ON sl.product_id = p.id
    JOIN branches b ON sl.branch_id = b.id
    WHERE ib.discount_percent > 0
      AND ib.days_until_expiry >= 0
      AND b.location = selected_location
    ORDER BY ib.days_until_expiry ASC;
$$;
ALTER FUNCTION public.get_discounted_deals(selected_location text) OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: branches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.branches (
    id integer NOT NULL,
    supermarket character varying(100),
    branch_name character varying(100),
    location character varying(150)
);


ALTER TABLE public.branches OWNER TO postgres;

--
-- Name: branches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.branches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.branches_id_seq OWNER TO postgres;

--
-- Name: branches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.branches_id_seq OWNED BY public.branches.id;


--
-- Name: inventory_batches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inventory_batches (
    id integer NOT NULL,
    listing_id integer,
    quantity integer,
    expiry_date date,
    discount_percent numeric(5,2) DEFAULT 0,
    days_until_expiry integer NOT NULL
);


ALTER TABLE public.inventory_batches OWNER TO postgres;

--
-- Name: inventory_batches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.inventory_batches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inventory_batches_id_seq OWNER TO postgres;

--
-- Name: inventory_batches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.inventory_batches_id_seq OWNED BY public.inventory_batches.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id integer NOT NULL,
    name character varying(100),
    category character varying(50),
    price numeric(10,2)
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
-- Name: store_listings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.store_listings (
    id integer NOT NULL,
    product_id integer,
    branch_id integer,
    price numeric(10,2)
);


ALTER TABLE public.store_listings OWNER TO postgres;

--
-- Name: store_listings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.store_listings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.store_listings_id_seq OWNER TO postgres;

--
-- Name: store_listings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.store_listings_id_seq OWNED BY public.store_listings.id;


--
-- Name: branches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.branches ALTER COLUMN id SET DEFAULT nextval('public.branches_id_seq'::regclass);


--
-- Name: inventory_batches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches ALTER COLUMN id SET DEFAULT nextval('public.inventory_batches_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: store_listings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.store_listings ALTER COLUMN id SET DEFAULT nextval('public.store_listings_id_seq'::regclass);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: inventory_batches inventory_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches
    ADD CONSTRAINT inventory_batches_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: store_listings store_listings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.store_listings
    ADD CONSTRAINT store_listings_pkey PRIMARY KEY (id);


--
-- Name: inventory_batches inventory_batches_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches
    ADD CONSTRAINT inventory_batches_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.store_listings(id);


--
-- Name: store_listings store_listings_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.store_listings
    ADD CONSTRAINT store_listings_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: store_listings store_listings_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.store_listings
    ADD CONSTRAINT store_listings_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- PostgreSQL database dump complete
--

\unrestrict 5YDdmyCBEutCk11ztsMlM8aDFE6TDFV12zsHOxxbvmQDfxYy7yDUyhvwSrTUwe2

