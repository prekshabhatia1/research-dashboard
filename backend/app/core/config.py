from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/research_db"

    # Auth
    JWT_SECRET: str = "change-me"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080  # 7 days

    # AI
    ANTHROPIC_API_KEY: str = ""

    # Data APIs
    FMP_API_KEY: str = ""
    NEWS_API_KEY: str = ""

    class Config:
        env_file = ".env"


# Single instance imported everywhere
settings = Settings()
