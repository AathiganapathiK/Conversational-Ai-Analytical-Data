import pandas as pd
from sqlalchemy import create_engine
import urllib

# SQL Server Configuration
SERVER_NAME = "localhost"
DATABASE_NAME = "adv_works"

connection_string = urllib.parse.quote_plus(
    f"DRIVER={{ODBC Driver 17 for SQL Server}};"
    f"SERVER={SERVER_NAME};"
    f"DATABASE={DATABASE_NAME};"
    f"Trusted_Connection=yes;"
)

engine = create_engine(
    f"mssql+pyodbc:///?odbc_connect={connection_string}"
)

# File Path
sales_file = r"C:\\Users\\aathi\\Downloads\\Sales\\Sales.csv"

print("Loading Sales.csv...")

# Read Tab Delimited File
df = pd.read_csv(
    sales_file,
    sep="\t",
    engine="python"
)

print("\nColumns:")
print(df.columns.tolist())

print("\nSample Data:")
print(df.head())

# Load into SQL Server
df.to_sql(
    "Sales",
    engine,
    if_exists="replace",
    index=False
)

print("\nSales table loaded successfully.")