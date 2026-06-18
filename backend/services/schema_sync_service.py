import uuid

from sqlalchemy import text

from database import engine

from services.database_connection_factory import (
    DatabaseConnectionFactory
)


class SchemaSyncService:

    @staticmethod
    def sync_schema(
        connection_record
    ):

        company_id = (
            connection_record["company_id"]
        )

        connection_id = (
            connection_record["connection_id"]
        )

        source_engine = (
            DatabaseConnectionFactory
            .create_engine_for_connection(
                connection_record
            )
        )

        # ----------------------------------
        # Delete Existing Metadata
        # ----------------------------------

        with engine.begin() as conn:

            # conn.execute(
            #     text("""
            #     DELETE FROM schema_relationships
            #     WHERE connection_id =
            #         :connection_id
            #     """),
            #     {
            #         "connection_id":
            #             connection_id
            #     }
            # )

            conn.execute(
                text("""
                DELETE sc
                FROM schema_columns sc
                INNER JOIN schema_tables st
                    ON sc.table_id =
                       st.table_id
                WHERE st.connection_id =
                    :connection_id
                """),
                {
                    "connection_id":
                        connection_id
                }
            )

            conn.execute(
                text("""
                DELETE FROM schema_tables
                WHERE connection_id =
                    :connection_id
                """),
                {
                    "connection_id":
                        connection_id
                }
            )

        # ----------------------------------
        # Discover Tables
        # ----------------------------------

        with source_engine.connect() as conn:

            tables = conn.execute(
                text("""
                SELECT
                    TABLE_SCHEMA,
                    TABLE_NAME,
                    TABLE_TYPE
                FROM
                    INFORMATION_SCHEMA.TABLES
                WHERE
                    TABLE_NAME NOT IN (
                        'database_connections',
                        'schema_tables',
                        'schema_columns',
                        'schema_relationships',
                        'schema_drift_events',
                        'users',
                        'roles',
                        'permissions',
                        'role_permissions',
                        'audit_logs',
                        'user_data_access',
                        'role_column_access',
                        'chat_sessions',
                        'chat_messages',
                        'user_queries',
                        'user_usage'
                    )
                ORDER BY
                    TABLE_SCHEMA,
                    TABLE_NAME
                """)
            ).fetchall()

        # ----------------------------------
        # Store Tables + Columns
        # ----------------------------------

        for table in tables:

            table_id = str(
                uuid.uuid4()
            )

            schema_name = (
                table.TABLE_SCHEMA
            )

            table_name = (
                table.TABLE_NAME
            )

            table_type = (
                table.TABLE_TYPE
            )

            with engine.begin() as conn:

                conn.execute(
                    text("""
                    INSERT INTO schema_tables
                    (
                        table_id,
                        company_id,
                        connection_id,
                        schema_name,
                        table_name,
                        table_type,
                        last_synced_at
                    )
                    VALUES
                    (
                        :table_id,
                        :company_id,
                        :connection_id,
                        :schema_name,
                        :table_name,
                        :table_type,
                        GETDATE()
                    )
                    """),
                    {
                        "table_id":
                            table_id,

                        "company_id":
                            company_id,

                        "connection_id":
                            connection_id,

                        "schema_name":
                            schema_name,

                        "table_name":
                            table_name,

                        "table_type":
                            table_type
                    }
                )

            # ------------------------------
            # Read Columns
            # ------------------------------

            with source_engine.connect() as conn:

                columns = conn.execute(
                    text("""
                    SELECT
                        COLUMN_NAME,
                        DATA_TYPE,
                        CHARACTER_MAXIMUM_LENGTH,
                        NUMERIC_PRECISION,
                        NUMERIC_SCALE,
                        IS_NULLABLE
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE
                        TABLE_SCHEMA =
                            :schema_name

                    AND TABLE_NAME =
                            :table_name
                    """),
                    {
                        "schema_name":
                            schema_name,

                        "table_name":
                            table_name
                    }
                ).fetchall()

            for column in columns:

                column_id = str(
                    uuid.uuid4()
                )

                is_nullable = (
                    str(column.IS_NULLABLE).upper() == "YES"
                )

                with engine.begin() as conn:

                    conn.execute(
                        text("""
                        INSERT INTO schema_columns
                        (
                            column_id,
                            company_id,
                            table_id,
                            column_name,
                            data_type,
                            max_length,
                            numeric_precision,
                            numeric_scale,
                            is_nullable
                        )
                        VALUES
                        (
                            :column_id,
                            :company_id,
                            :table_id,
                            :column_name,
                            :data_type,
                            :max_length,
                            :numeric_precision,
                            :numeric_scale,
                            :is_nullable
                        )
                        """),
                        {
                            "column_id": column_id,
                            "company_id": company_id,
                            "table_id": table_id,
                            "column_name": column.COLUMN_NAME,
                            "data_type": column.DATA_TYPE,
                            "max_length": column.CHARACTER_MAXIMUM_LENGTH,
                            "numeric_precision": column.NUMERIC_PRECISION,
                            "numeric_scale": column.NUMERIC_SCALE,
                            "is_nullable": is_nullable
                        }
                    )

        return {
            "success": True,
            "message":
                "Schema sync completed"
        }