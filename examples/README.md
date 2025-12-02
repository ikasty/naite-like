# Naite Examples

이 디렉토리는 Naite 테스트 프레임워크의 실제 사용 예제를 포함합니다.

## 구조

```
examples/
├── src/              # Naite.t()가 포함된 프로덕션 코드
│   └── user-service.ts
├── tests/            # runWithContext()를 사용하는 테스트 코드
│   └── user-service.test.ts
└── package.json
```

## 실행 방법

### 1. 루트 디렉토리에서 빌드

```bash
# 프로젝트 루트에서
cd ..
pnpm build
```

### 2. 테스트 실행

```bash
# examples 디렉토리에서
cd examples
pnpm install
pnpm test
```

## 예제 설명

### src/user-service.ts

프로덕션 코드 예제로, Naite.t()를 사용하여 실행 흐름을 추적합니다:

- `getUserById()`: 사용자 조회 및 유효성 검증
- `processUserData()`: 사용자 데이터 처리
- `complexUserOperation()`: 복잡한 비즈니스 로직

### tests/user-service.test.ts

테스트 코드 예제로, runWithContext()를 사용하여 Naite 컨텍스트에서 테스트를 실행합니다:

- ✅ 정상 케이스 검증
- ❌ 에러 케이스에서도 실행 흐름 추적
- 🔍 Naite.get()으로 중간 상태 검증
- 📊 와일드카드 패턴과 필터링 활용

## 주요 학습 포인트

1. **함수가 완성되지 않아도 테스트 가능**
   - `complexUserOperation()`이 실패해도 어디까지 실행되었는지 확인

2. **중간 과정 검증**
   - `Naite.get('step').result()`로 전체 실행 흐름 확인
   - `Naite.get('validation').first()`로 검증 결과 확인

3. **에러 상황 디버깅**
   - try-catch-finally 패턴으로 에러 후에도 트레이스 수집
   - 정확히 어느 단계에서 실패했는지 파악

4. **복잡한 쿼리**
   - 와일드카드: `Naite.get('operation:*')`
   - 필터링: `.where('data', '=', 'value')`
   - 체이닝: `.fromFile().where().first()`
