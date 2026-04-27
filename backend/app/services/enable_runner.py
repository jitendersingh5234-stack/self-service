import os
import json
import requests

GITLAB_URL = "https://gitlab.com"
# TOKEN = os.getenv("GITLAB_TOKEN")
TOKEN = "glpat-1pC18MHDGjoXlWuw2BNn9m86MQp1OmpuYXl0Cw.01.1207oee5u"

HEADERS = {"PRIVATE-TOKEN": TOKEN}


def enable_runners(project_id: int, pipeline_type: str):
    with open("app/data/runners.json") as f:
        runners = json.load(f)

    for tag in runners.get(pipeline_type, []):
        requests.post(
            f"{GITLAB_URL}/api/v4/projects/{project_id}/runners",
            headers=HEADERS,
            json={"tag_list": [tag]}
        )
