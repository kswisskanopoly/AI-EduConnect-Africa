from fastapi.testclient import TestClient

from app.main import app
from app.request_size import DEFAULT_MAX_REQUEST_BODY_BYTES


client = TestClient(app)


def test_request_body_over_limit_is_rejected():
    response = client.post(
        "/not-a-real-endpoint",
        content=b"x" * (DEFAULT_MAX_REQUEST_BODY_BYTES + 1),
    )

    assert response.status_code == 413
    assert response.json() == {"detail": "Request body is too large."}


def test_request_body_at_limit_is_not_rejected_by_size_middleware():
    response = client.post(
        "/not-a-real-endpoint",
        content=b"x" * DEFAULT_MAX_REQUEST_BODY_BYTES,
    )

    # The router returns 404, proving the size middleware allowed the body.
    assert response.status_code == 404


def test_health_endpoint_is_unaffected_by_request_body_limit():
    response = client.get("/health")

    assert response.status_code == 200
