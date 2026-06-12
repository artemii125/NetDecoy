DO
$$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'netdecoy') THEN
    CREATE ROLE netdecoy LOGIN PASSWORD 'netdecoy_password';
  ELSE
    ALTER ROLE netdecoy WITH LOGIN PASSWORD 'netdecoy_password';
  END IF;
END
$$;

SELECT 'CREATE DATABASE netdecoy OWNER netdecoy'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'netdecoy')\gexec

ALTER DATABASE netdecoy OWNER TO netdecoy;
