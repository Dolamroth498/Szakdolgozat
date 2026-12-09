import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthComponent } from './auth.component';
import { AuthService } from './auth.service';

describe('AuthComponent', () => {
  let actionParam: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(() => {
    actionParam = new BehaviorSubject(convertToParamMap({ action: 'register' }));

    TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: actionParam.asObservable() },
        },
        {
          provide: AuthService,
          useValue: { login: jasmine.createSpy(), register: jasmine.createSpy() },
        },
        { provide: Router, useValue: { navigateByUrl: jasmine.createSpy() } },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  it('updates the displayed form when the action route parameter changes', () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Regisztráció');

    actionParam.next(convertToParamMap({ action: 'login' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Bejelentkezés');
    expect(fixture.nativeElement.querySelector('input[name="name"]')).toBeNull();

    actionParam.next(convertToParamMap({ action: 'register' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Regisztráció');
    expect(fixture.nativeElement.querySelector('input[name="name"]')).not.toBeNull();
    fixture.destroy();
  });
});
