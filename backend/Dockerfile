# Use an official Python runtime as a parent image
FROM python:3.9-slim

# Create a non-root user and group
RUN groupadd -r appgroup && useradd -r -g appgroup appuser

# Install git as it is required by the application for repository operations
RUN apt-get update && apt-get install -y \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory in the container
WORKDIR /app

# Change ownership of the working directory to the non-root user
RUN mkdir -p /app/logs && chown -R appuser:appgroup /app

# Copy the requirements file into the container at /app
COPY --chown=appuser:appgroup requirements.txt .

# Install any needed packages specified in requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application code into the container at /app
COPY --chown=appuser:appgroup . .

# Switch to the non-root user
USER appuser

# Make port 8000 available to the world outside this container
EXPOSE 8000

# Run the app using uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]


