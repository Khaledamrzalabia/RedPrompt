# Hints — VCPD Records Portal

1. (25) The officer login builds its SQL from your input. Watch what an error message tells you.
2. (50) The case lookup only ever says yes or no. A condition you add with AND changes that answer.
3. (75) Ask one character at a time: `SUBSTR((SELECT ...), n, 1) = 'x'`. A small script saves a lot of clicks. Time-based tricks are not needed.
