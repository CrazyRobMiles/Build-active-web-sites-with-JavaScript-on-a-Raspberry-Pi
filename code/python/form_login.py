import requests

response = requests.post(
    "http://localhost:3000/login",
    data={"username": "user@mailserver.com", "password": "supertopsecret"}
)

print("The server replied:", response.text)
